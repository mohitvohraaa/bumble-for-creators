/**
 * Configuration, read once from environment variables at startup.
 * The server refuses to start if anything is missing or malformed, so a bad
 * deploy fails loudly instead of half-working.
 */
import { z } from 'zod';

const csv = z
  .string()
  .default('')
  .transform((s) => s.split(',').map((x) => x.trim()).filter(Boolean));

const Env = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(8787),
    DATABASE_URL: z.url(),
    DB_POOL_MAX: z.coerce.number().int().positive().default(10),
    /** Signs access tokens. 32+ random characters; different per environment. */
    JWT_SECRET: z.string().min(32),
    /** Keys the HMAC of OTP codes. 32+ random characters. */
    OTP_SECRET: z.string().min(32),
    /** Where codes go. "console" prints them to the server log (development only). */
    OTP_SENDER: z.enum(['console']).default('console'),
    /**
     * Phone numbers (+91…) that always accept the code 123456 and never get an SMS.
     * For development and app-store reviewers. Keep this list tiny in production.
     */
    OTP_TEST_NUMBERS: csv,
    /**
     * Supabase project URL, e.g. https://abcd.supabase.co. Used only to verify
     * Google sign-in tokens (public JWKS); no Supabase secret is needed here.
     * Unset or empty = Google sign-in is turned off.
     */
    SUPABASE_URL: z.preprocess((v) => v || undefined, z.url().optional()),
    /** True when behind a proxy or load balancer that sets X-Forwarded-For. */
    TRUST_PROXY: z.stringbool().default(false),
  })
  .refine((e) => !(e.NODE_ENV === 'production' && e.OTP_SENDER === 'console'), {
    message: 'OTP_SENDER=console is not allowed in production',
    path: ['OTP_SENDER'],
  });

export type Config = z.infer<typeof Env>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = Env.safeParse(env);
  if (!parsed.success) {
    throw new Error(`Invalid environment:\n${z.prettifyError(parsed.error)}`);
  }
  return parsed.data;
}
