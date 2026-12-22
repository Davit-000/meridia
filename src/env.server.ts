import {z} from 'zod';

const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => value || undefined, schema.optional());

const EnvSchema = z.object({
  APPROVAL_TOKEN_KEY: z.string().min(32),
  DATA_DIR: z.string().default('./.data'),
  DATABASE_URL: optional(z.url({protocol: /^postgres(ql)?$/})),
  PUBLIC_ORIGIN: optional(z.url().transform((url) => new URL(url).origin)),
  ADDRESS_HEADER: optional(z.string()),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(120),
});

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(
    `Check the environment variables:\n${z.prettifyError(parsed.error)}`,
  );
}

export const env = parsed.data;
