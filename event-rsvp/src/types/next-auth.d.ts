import { DefaultSession } from "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    twoFactorVerified?: boolean;
    user: {
      id: string;
      twoFactorVerified?: boolean;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    twoFactorVerified?: boolean;
    sessionEpoch?: string;
  }
}
