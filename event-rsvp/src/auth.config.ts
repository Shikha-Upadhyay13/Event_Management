import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";
import Resend from "next-auth/providers/resend";

const providers: NextAuthConfig["providers"] = [];

if (process.env.AUTH_RESEND_KEY) {
  providers.push(
    Resend({
      apiKey: process.env.AUTH_RESEND_KEY,
      from: process.env.EMAIL_FROM ?? "Event RSVP <onboarding@resend.dev>",
    }),
  );
}

if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) {
  providers.push(
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }),
  );
}

const hostPrefixes = [
  "/dashboard",
  "/events",
  "/vendors",
  "/assistant",
  "/people",
  "/settings",
];

export const authConfig = {
  providers,
  pages: {
    signIn: "/login",
    verifyRequest: "/login/check-email",
    error: "/login",
  },
  session: { strategy: "jwt" },
  callbacks: {
    authorized({ auth, request }) {
      const { pathname } = request.nextUrl;
      const isHostArea = hostPrefixes.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
      );
      if (isHostArea) {
        return !!auth?.user;
      }
      return true;
    },
    jwt({ token, user, trigger, session }) {
      if (user?.id) {
        token.sub = user.id;
        // Fresh sign-in must pass 2FA when enabled (checked in host layout).
        token.twoFactorVerified = false;
      }
      if (user?.name) {
        token.name = user.name;
      }
      if (trigger === "update") {
        if (session?.user?.name) {
          token.name = session.user.name;
        }
        if (typeof session?.twoFactorVerified === "boolean") {
          token.twoFactorVerified = session.twoFactorVerified;
        }
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
      }
      if (session.user && typeof token.name === "string") {
        session.user.name = token.name;
      }
      if (session.user) {
        session.user.twoFactorVerified = Boolean(token.twoFactorVerified);
      }
      return session;
    },
  },
  trustHost: true,
} satisfies NextAuthConfig;
