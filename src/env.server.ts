import {z} from 'zod';

const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => value || undefined, schema.optional());

const EnvSchema = z.object({
  APPROVAL_TOKEN_KEY: z.string().min(32),
  DATA_DIR: z.string().default('./.data'),
  PUBLIC_ORIGIN: optional(z.url().transform((url) => new URL(url).origin)),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(120),
});

export const env = EnvSchema.parse(process.env);
