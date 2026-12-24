"use server";

import { headers } from "next/headers";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { auth, signIn } from "@/auth";
import { withDbRetry } from "@/lib/db";
import {
  hashPassword,
  validatePassword,
  verifyPassword,
} from "@/lib/password";
import { registerPasswordUser } from "@/lib/password-auth";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
} from "@/lib/validations";

type ActionState = { error?: string; ok?: boolean } | null;

async function clientIp() {
  const headerStore = await headers();
  return (
    headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headerStore.get("x-real-ip") ||
    "unknown"
  );
}

function safeCallbackUrl(value: string | undefined) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/dashboard";
  }
  return value;
}

export async function passwordLoginAction(formData: FormData) {
  const parsed = loginSchema.safeParse({
    username: formData.get("username"),
    password: formData.get("password"),
    callbackUrl: formData.get("callbackUrl") || "",
  });
  const callbackUrl = safeCallbackUrl(
    parsed.success ? parsed.data.callbackUrl : undefined,
  );

  if (!parsed.success) {
    redirect("/login?error=CredentialsSignin");
  }

  const ip = await clientIp();
  const limited = rateLimit(
    `login:${ip}:${parsed.data.username.toLowerCase()}`,
    8,
    15 * 60 * 1000,
  );
  if (!limited.ok) {
    redirect("/login?error=RateLimited");
  }

  try {
    await signIn("password", {
      username: parsed.data.username,
      password: parsed.data.password,
      redirectTo: callbackUrl,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      redirect(`/login?error=${error.type}`);
    }
    throw error;
  }
}

export async function registerAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = registerSchema.safeParse({
    username: formData.get("username"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
    name: formData.get("name") || "",
    email: formData.get("email") || "",
  });
  if (!parsed.success) {
    return { error: "Check the username and password, then try again." };
  }
  if (parsed.data.password !== parsed.data.confirmPassword) {
    return { error: "Passwords do not match." };
  }
  if (process.env.AUTH_ALLOW_REGISTER === "false") {
    return { error: "New accounts are closed on this site." };
  }

  const ip = await clientIp();
  const limited = rateLimit(`register:${ip}`, 6, 15 * 60 * 1000);
  if (!limited.ok) {
    return { error: "Too many attempts. Wait a few minutes and try again." };
  }

  try {
    const created = await withDbRetry(() =>
      registerPasswordUser({
        username: parsed.data.username,
        password: parsed.data.password,
        name: parsed.data.name,
        email: parsed.data.email,
      }),
    );
    if (!created.ok) {
      return { error: created.error };
    }
  } catch {
    return { error: "Could not create the account. Try again." };
  }

  try {
    await signIn("password", {
      username: parsed.data.username,
      password: parsed.data.password,
      redirectTo: "/dashboard",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      redirect("/login?error=CredentialsSignin");
    }
    throw error;
  }
  return { ok: true };
}

export async function changePasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await auth();
  if (!session?.user?.id) {
    return { error: "Please sign in again." };
  }

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword") || "",
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { error: "Check the new password and try again." };
  }
  if (parsed.data.newPassword !== parsed.data.confirmPassword) {
    return { error: "New passwords do not match." };
  }
  const passwordError = validatePassword(parsed.data.newPassword);
  if (passwordError) {
    return { error: passwordError };
  }

  const limited = rateLimit(
    `password-change:${session.user.id}`,
    6,
    15 * 60 * 1000,
  );
  if (!limited.ok) {
    return { error: "Too many attempts. Wait a few minutes and try again." };
  }

  try {
    const user = await withDbRetry(() =>
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: { passwordHash: true },
      }),
    );
    if (!user) {
      return { error: "Please sign in again." };
    }
    if (user.passwordHash) {
      const current = parsed.data.currentPassword || "";
      const ok = await verifyPassword(current, user.passwordHash);
      if (!ok) {
        return { error: "Current password is incorrect." };
      }
    }

    const passwordHash = await hashPassword(parsed.data.newPassword);
    await withDbRetry(() =>
      prisma.user.update({
        where: { id: session.user.id },
        data: { passwordHash },
      }),
    );
    return { ok: true };
  } catch {
    return { error: "Could not update the password. Try again." };
  }
}
