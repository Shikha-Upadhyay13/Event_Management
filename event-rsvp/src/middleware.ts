import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

export default NextAuth(authConfig).auth;

export const config = {
  matcher: [
    "/dashboard",
    "/dashboard/:path*",
    "/events",
    "/events/:path*",
    "/vendors",
    "/vendors/:path*",
    "/assistant",
    "/assistant/:path*",
    "/people",
    "/people/:path*",
    "/settings",
    "/settings/:path*",
    "/api/assistant",
  ],
};
