import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { authConfig } from "./auth.config";
import {
  appendAuditLog,
  findUserByEmail,
  recordUserLogin,
} from "@/db/store";
import {
  checkRateLimit,
  clearRateLimit,
  recordFailedAttempt,
} from "@/lib/rate-limit";
import { EMAIL_REGEX, normalizeEmail } from "@/lib/validation";

class RateLimitedError extends CredentialsSignin {
  code = "rate_limited";
}

class SuspendedAccountError extends CredentialsSignin {
  code = "account_suspended";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const rawEmail =
          typeof credentials?.email === "string" ? credentials.email : "";
        const rawPassword =
          typeof credentials?.password === "string" ? credentials.password : "";

        const email = normalizeEmail(rawEmail);
        if (!EMAIL_REGEX.test(email) || !rawPassword) {
          return null;
        }

        const rate = checkRateLimit(`login:${email}`);
        if (!rate.allowed) {
          await appendAuditLog({
            action: "LOGIN_LOCKED",
            actorEmail: email,
            target: "Credentials Auth",
            detail: `Blocked login attempt during ${rate.retryAfterSeconds}s lockout`,
            severity: "critical",
          });
          throw new RateLimitedError();
        }

        const user = await findUserByEmail(email);
        if (!user) {
          recordFailedAttempt(`login:${email}`);
          await appendAuditLog({
            action: "LOGIN_FAILED",
            actorEmail: email,
            target: "Credentials Auth",
            detail: "Unknown email address",
            severity: "warning",
          });
          return null;
        }

        if (user.status !== "active") {
          await appendAuditLog({
            action: "LOGIN_FAILED",
            actorEmail: email,
            target: "Credentials Auth",
            detail: "Attempted sign-in to suspended account",
            severity: "critical",
          });
          throw new SuspendedAccountError();
        }

        const passwordValid = bcrypt.compareSync(rawPassword, user.passwordHash);
        if (!passwordValid) {
          const nextRate = recordFailedAttempt(`login:${email}`);
          await appendAuditLog({
            action: nextRate.allowed ? "LOGIN_FAILED" : "LOGIN_LOCKED",
            actorEmail: email,
            target: "Credentials Auth",
            detail: nextRate.allowed
              ? `Invalid password (${nextRate.remaining} attempts remaining)`
              : "Too many failed attempts — account temporarily locked",
            severity: nextRate.allowed ? "warning" : "critical",
          });
          return null;
        }

        clearRateLimit(`login:${email}`);
        await recordUserLogin(user.id);
        await appendAuditLog({
          action: "LOGIN_SUCCESS",
          actorEmail: user.email,
          target: user.role.toUpperCase(),
          detail: "Signed in successfully via NextAuth Credentials",
          severity: "info",
        });

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        };
      },
    }),
  ],
});
