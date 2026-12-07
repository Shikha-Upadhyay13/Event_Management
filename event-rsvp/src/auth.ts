import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { authConfig } from "@/auth.config";
import { withDbRetry } from "@/lib/db";
import { prisma } from "@/lib/prisma";

const providers = [...authConfig.providers];

// Local host login when Resend is not configured.
if (!process.env.AUTH_RESEND_KEY) {
  providers.push(
    Credentials({
      id: "dev-login",
      name: "Dev login",
      credentials: {
        email: { label: "Email", type: "email" },
      },
      async authorize(credentials) {
        const email = String(credentials?.email ?? "")
          .trim()
          .toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return null;
        }

        const user = await withDbRetry(() =>
          prisma.user.upsert({
            where: { email },
            update: {},
            create: {
              email,
              name: email.split("@")[0] || "Host",
              emailVerified: new Date(),
            },
          }),
        );

        return {
          id: user.id,
          email: user.email ?? email,
          name: user.name,
          image: user.image,
        };
      },
    }),
  );
}

export const { handlers, auth, signIn, signOut, unstable_update } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  providers,
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, trigger, session }) {
      if (user?.id) {
        token.sub = user.id;
        const dbUser = await withDbRetry(() =>
          prisma.user.findUnique({
            where: { id: user.id },
            select: { twoFactorEnabled: true, name: true },
          }),
        );
        token.twoFactorVerified = !dbUser?.twoFactorEnabled;
        if (dbUser?.name) {
          token.name = dbUser.name;
        }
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
  },
});
