import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";
import Resend from "next-auth/providers/resend";

const providers: NextAuthConfig["providers"] = [
  Resend({
    apiKey: process.env.AUTH_RESEND_KEY || "re_placeholder",
    from: process.env.EMAIL_FROM ?? "Event RSVP <onboarding@resend.dev>",
    ...(process.env.AUTH_RESEND_KEY
      ? {}
      : {
          sendVerificationRequest: async ({ identifier, url }) => {
            console.info(`[dev-auth] Magic link for ${identifier}: ${url}`);
          },
        }),
  }),
];

if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) {
  providers.push(
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }),
  );
}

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
      const isHostArea =
        pathname.startsWith("/dashboard") || pathname.startsWith("/events");
      if (isHostArea) {
        return !!auth?.user;
      }
      return true;
    },
    jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
      }
      return session;
    },
  },
  trustHost: true,
} satisfies NextAuthConfig;
