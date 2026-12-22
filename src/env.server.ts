import {z} from 'zod';

const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => value || undefined, schema.optional());

/** `require` checks the certificate too, but `pg` warns that this will change. */
const postgresUrl = z
  .url({protocol: /^postgres(ql)?$/})
  .transform((url) => url.replace('sslmode=require', 'sslmode=verify-full'));

const EnvSchema = z
  .object({
    APPROVAL_TOKEN_KEY: z.string().min(32),
    DATA_DIR: z.string().default('./.data'),
    DATABASE_URL: optional(postgresUrl),
    DATABASE_URL_UNPOOLED: optional(
      postgresUrl.refine((url) => !new URL(url).hostname.includes('-pooler.'), {
        error: 'Migrations need the direct address, without -pooler',
      }),
    ),
    PUBLIC_ORIGIN: optional(z.url().transform((url) => new URL(url).origin)),
    RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(120),
    VERCEL: z.string().optional(),
  })
  .refine(({VERCEL, DATABASE_URL}) => !VERCEL || DATABASE_URL, {
    error: 'Vercel keeps no files, so the database has to be elsewhere',
    path: ['DATABASE_URL'],
  });

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(
    `Check the environment variables:\n${z.prettifyError(parsed.error)}`,
  );
}

export const env = parsed.data;
