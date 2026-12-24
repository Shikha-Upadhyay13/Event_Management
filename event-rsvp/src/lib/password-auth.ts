import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  normalizeUsername,
  placeholderEmailForUsername,
  timingSafeEqualString,
  validatePassword,
  validateUsername,
  verifyPassword,
} from "@/lib/password";

function bootstrapUsername() {
  return normalizeUsername(process.env.AUTH_BOOTSTRAP_USERNAME ?? "");
}

function bootstrapEmail() {
  return (process.env.AUTH_BOOTSTRAP_EMAIL ?? "").trim().toLowerCase();
}

function bootstrapPassword() {
  return process.env.AUTH_BOOTSTRAP_PASSWORD ?? "";
}

function matchesBootstrap(identifier: string, password: string) {
  const expectedPassword = bootstrapPassword();
  if (!expectedPassword) return false;
  const username = bootstrapUsername();
  const email = bootstrapEmail();
  const idMatch =
    (username && identifier === username) || (email && identifier === email);
  if (!idMatch) return false;
  return timingSafeEqualString(password, expectedPassword);
}

async function findUserByLogin(identifier: string) {
  return prisma.user.findFirst({
    where: {
      OR: [{ username: identifier }, { email: identifier }],
    },
  });
}

/**
 * Verify username/email + password. Passwordless accounts can sign in once
 * with AUTH_BOOTSTRAP_* env credentials, which then stores a password hash.
 */
export async function authorizePasswordLogin(
  rawIdentifier: string,
  password: string,
) {
  const identifier = rawIdentifier.trim().toLowerCase();
  if (!identifier || !password) return null;

  const user = await findUserByLogin(identifier);

  if (user?.passwordHash) {
    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) return null;
    return user;
  }

  if (!matchesBootstrap(identifier, password)) {
    return null;
  }

  const passwordHash = await hashPassword(password);
  const username =
    user?.username ||
    bootstrapUsername() ||
    (identifier.includes("@") ? null : identifier);
  const email =
    user?.email ||
    bootstrapEmail() ||
    (identifier.includes("@")
      ? identifier
      : placeholderEmailForUsername(username || "host"));

  if (user) {
    return prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        username: user.username || username,
      },
    });
  }

  if (username) {
    const taken = await prisma.user.findUnique({ where: { username } });
    if (taken) return null;
  }

  return prisma.user.create({
    data: {
      email,
      username,
      name: username || email.split("@")[0] || "Host",
      passwordHash,
      emailVerified: new Date(),
    },
  });
}

export async function registerPasswordUser(input: {
  username: string;
  password: string;
  name?: string;
  email?: string;
}): Promise<{ ok: true; userId: string } | { ok: false; error: string }> {
  const username = normalizeUsername(input.username);
  const usernameError = validateUsername(username);
  if (usernameError) return { ok: false, error: usernameError };
  const passwordError = validatePassword(input.password);
  if (passwordError) return { ok: false, error: passwordError };

  const email = (input.email?.trim().toLowerCase() ||
    placeholderEmailForUsername(username)) as string;

  const existingUsername = await prisma.user.findUnique({
    where: { username },
  });
  if (existingUsername) {
    return { ok: false, error: "That username is already taken." };
  }
  const existingEmail = await prisma.user.findUnique({ where: { email } });
  if (existingEmail) {
    return { ok: false, error: "That email is already in use." };
  }

  const user = await prisma.user.create({
    data: {
      username,
      email,
      name: input.name?.trim() || username,
      passwordHash: await hashPassword(input.password),
      emailVerified: new Date(),
    },
  });
  return { ok: true, userId: user.id };
}
