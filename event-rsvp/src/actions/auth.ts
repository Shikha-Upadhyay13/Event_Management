"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";

export async function devLoginAction(formData: FormData) {
  const email = String(formData.get("email") || "").trim();
  const callbackUrl = String(formData.get("callbackUrl") || "/dashboard");

  try {
    await signIn("dev-login", {
      email,
      redirectTo: callbackUrl,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      redirect(`/login?error=${error.type}`);
    }
    throw error;
  }
}

export async function magicLinkAction(formData: FormData) {
  const email = String(formData.get("email") || "").trim();
  const callbackUrl = String(formData.get("callbackUrl") || "/dashboard");

  try {
    await signIn("resend", {
      email,
      redirectTo: callbackUrl,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      redirect(`/login?error=${error.type}`);
    }
    throw error;
  }
}
