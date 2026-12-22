import type {
  ChatMessage,
  ChatRequest,
  ProviderSession,
} from '@tensorpass/aiconnect';

import {z} from 'zod';

import {UnusableAnswer} from '#/integrations/ai-connect/unusable-answer';

const MAX_TOKENS = 4_000;

type StructuredRequest<T> = Readonly<{
  session: ProviderSession;
  name: string;
  schema: z.ZodType<T>;
  messages: Array<ChatMessage>;
  signal?: AbortSignal;
  /** An answer the model already gave to these messages. Saves a request. */
  given?: string;
  /** Finds what the schema cannot, in words the model can act on. */
  findProblem?: (value: T) => string | null;
}>;

/** What asks a provider for JSON of this shape, and for no more tools. */
export const structuredOptions = (
  name: string,
  schema: z.ZodType,
): ChatRequest['options'] => ({
  maxTokens: MAX_TOKENS,
  toolChoice: 'none',
  responseFormat: {
    type: 'json',
    name,
    schema: z.toJSONSchema(schema, {io: 'input'}),
  },
});

/** Some models write null for a field they leave out, or add a code fence. */
const parseJson = (text: string): unknown =>
  JSON.parse(
    text.trim().replace(/^```(?:json)?\s*|\s*```$/g, ''),
    (_key, value: unknown) => value ?? undefined,
  );

type Reading<T> = {value: T} | {problem: string};

const read = <T>(
  text: string,
  {schema, findProblem}: StructuredRequest<T>,
): Reading<T> => {
  let json: unknown;
  try {
    json = parseJson(text);
  } catch {
    return {problem: 'It is not valid JSON.'};
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) return {problem: z.prettifyError(parsed.error)};
  const problem = findProblem?.(parsed.data);
  return problem ? {problem} : {value: parsed.data};
};

/**
 * One typed answer from the visitor's model. Providers enforce a schema to
 * different degrees, so the answer is checked here too, and a wrong one goes
 * back once with the reasons.
 */
export const askForStructured = async <T>(
  request: StructuredRequest<T>,
): Promise<T> => {
  const {session, name, schema, signal} = request;
  const ask = async (messages: Array<ChatMessage>) => {
    const {message} = await session.chat({
      messages,
      signal,
      options: structuredOptions(name, schema),
    });
    return message.content;
  };

  const first = request.given ?? (await ask(request.messages));
  const reading = read(first, request);
  if ('value' in reading) return reading.value;

  const second = await ask([
    ...request.messages,
    {role: 'assistant', content: first || '{}'},
    {
      role: 'user',
      content: `That answer cannot be used. ${reading.problem}\nSend the whole corrected JSON object and nothing else.`,
    },
  ]);
  const corrected = read(second, request);
  if ('value' in corrected) return corrected.value;

  throw new UnusableAnswer(
    'The answer came in a form this page could not use. Try again, or connect an AI with a stronger model.',
  );
};
