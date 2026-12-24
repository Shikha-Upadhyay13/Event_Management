import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { authConfig } from "@/auth.config";
import { withDbRetry } from "@/lib/db";
import { authorizePasswordLogin } from "@/lib/password-auth";
import { prisma } from "@/lib/prisma";
import {
  currentSessionEpoch,
  tokenHasCurrentEpoch,
} from "@/lib/session-epoch";

const providers = [
  ...authConfig.providers,
  Credentials({
    id: "password",
    name: "Username and password",
    credentials: {
      username: { label: "Username", type: "text" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      const username = String(credentials?.username ?? "");
      const password = String(credentials?.password ?? "");
      const user = await withDbRetry(() =>
        authorizePasswordLogin(username, password),
      );
      if (!user) return null;
      return {
        id: user.id,
        email: user.email,
        name: user.name,
        image: user.image,
      };
    },
  }),
];

export const { handlers, auth, signIn, signOut, unstable_update } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  providers,
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, trigger, session }) {
      if (user?.id) {
        token.sub = user.id;
        token.sessionEpoch = currentSessionEpoch();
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
      } else if (!tokenHasCurrentEpoch(token)) {
        return {};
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
