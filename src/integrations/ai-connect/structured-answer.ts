import type {
  ChatMessage,
  ChatRequest,
  ChatResponse,
  ProviderSession,
} from '@tensorpass/aiconnect';
import type {Unusable} from '#/integrations/ai-connect/unusable-answer';

import {failureCodeOf} from '@tensorpass/aiconnect';
import {z} from 'zod';

import {jsonObjectsIn} from '#/integrations/ai-connect/json-in-text';
import {providerSchema} from '#/integrations/ai-connect/provider-schema';
import {UnusableAnswer} from '#/integrations/ai-connect/unusable-answer';

/**
 * Room for the thoughts of a reasoning model, which count as well. Our longest
 * answer is a plan of about 1,500 tokens. OpenRouter wants credit for all of the
 * room before it answers, so it is not the most that a model could take.
 */
const ROOM = 16_000;

/** For a provider that refused the first request. Older models take no more. */
const PLAIN_ROOM = 8_000;

/** An answer, one correction, and one more where the format was refused. */
const REQUESTS = 3;

const WORDS: Readonly<Record<Unusable, string>> = {
  form: 'The AI answered in a form that this page could not read. Try again, or connect an AI with a stronger model.',
  empty:
    'The AI sent an empty answer. Try again, or choose another model for this site.',
  cut: 'The answer was cut off before it was complete. A model that thinks for long can use up the room for its answer. Try again, or choose another model.',
  withheld:
    'The provider of this AI held the answer back. Try again, or connect another AI.',
  refused: 'The check of this page refused the answer.',
};

/** The shape in words, for a prompt. Not every provider enforces a schema. */
export const inShape = (schema: z.ZodType) =>
  `Answer with one JSON object and nothing else, with no words before or after it. This is its JSON schema:\n${JSON.stringify(providerSchema(schema))}`;

/** The provider took offence at the request itself, and not at the account. */
const isRefusedRequest = (error: unknown) => {
  const {status} = (error ?? {}) as {status?: unknown};
  const code = failureCodeOf(error);
  // OpenRouter finds no model where none it may use takes a format.
  if (status === 404) return code === 'model_unavailable';
  return (
    (status === 400 || status === 422) &&
    (code === null || code === 'provider_refused')
  );
};

type Given = Pick<ChatResponse, 'finishReason'> &
  Readonly<{message: Pick<ChatResponse['message'], 'content'>}>;

type Reading<T> =
  | {value: T}
  /** `problem` is for the model. */
  | {because: Unusable; problem: string};

type Question<T> = Readonly<{
  messages: Array<ChatMessage>;
  signal?: AbortSignal;
  /** An answer the model already gave to these messages. Saves a request. */
  given?: Given;
  /** Finds what the schema cannot, in words the model can act on. */
  findProblem?: (value: T) => string | null;
}>;

type Format<T> = Readonly<{
  session: ProviderSession;
  name: string;
  schema: z.ZodType<T>;
  /** The most that all its requests may be. */
  requests?: number;
}>;

/**
 * Typed answers from the visitor's model. Providers enforce a schema to
 * different degrees, and some refuse it, so each answer is read with patience
 * and then checked here.
 */
export class StructuredChat<T> {
  readonly #format: Format<T>;
  readonly #shape: ReturnType<typeof providerSchema>;
  #left: number;
  /** The provider refused the format, so it is not sent again. */
  #plain = false;

  constructor(format: Format<T>) {
    this.#format = format;
    this.#shape = providerSchema(format.schema);
    this.#left = format.requests ?? REQUESTS;
  }

  /** One request for JSON of this shape, and one more if that is refused. */
  async chat(request: ChatRequest): Promise<ChatResponse> {
    const {session, name} = this.#format;
    this.#left -= 1;
    if (this.#plain) return this.#chatPlainly(request);
    try {
      return await session.chat({
        ...request,
        options: {
          maxTokens: ROOM,
          responseFormat: {type: 'json', name, schema: this.#shape},
        },
      });
    } catch (error) {
      if (!isRefusedRequest(error) || this.#left < 1) throw error;
      this.#plain = true;
      this.#left -= 1;
      return this.#chatPlainly(request);
    }
  }

  #chatPlainly(request: ChatRequest) {
    const options = {maxTokens: PLAIN_ROOM};
    return this.#format.session.chat({...request, options});
  }

  /** One answer. A wrong one goes back once, with the reasons. */
  async answer(question: Question<T>): Promise<T> {
    const {messages, signal, given, findProblem} = question;
    const first = given ?? (await this.chat({messages, signal}));
    const reading = this.#read(first, findProblem);
    if ('value' in reading) return reading.value;
    if (reading.because === 'withheld' || this.#left < 1) {
      throw unusable(reading, 1);
    }

    const readable =
      reading.because === 'form' || reading.because === 'refused';
    const second = await this.chat({
      signal,
      messages: [
        ...messages,
        {role: 'assistant', content: readable ? first.message.content : '{}'},
        {
          role: 'user',
          content: `That answer cannot be used. ${reading.problem}\nSend the whole answer again. ${inShape(this.#format.schema)}`,
        },
      ],
    });
    const corrected = this.#read(second, findProblem);
    if ('value' in corrected) return corrected.value;
    throw unusable(corrected, 2);
  }

  #read(
    {message: {content}, finishReason}: Given,
    findProblem?: (value: T) => string | null,
  ): Reading<T> {
    const reading = this.#readForm(content);
    if ('value' in reading) {
      const problem = findProblem?.(reading.value);
      return problem ? {because: 'refused', problem} : reading;
    }
    if (finishReason === 'contentFilter') {
      return {because: 'withheld', problem: 'It was held back.'};
    }
    if (finishReason === 'length') {
      return {
        because: 'cut',
        problem:
          'It was cut off before its end. Think less, and keep every text short.',
      };
    }
    return content.trim()
      ? reading
      : {because: 'empty', problem: 'It was empty.'};
  }

  #readForm(content: string): Reading<T> {
    const found = jsonObjectsIn(content);
    const tries = found.map((value) => this.#check(value));
    const values = new Map(
      tries.flatMap((one) =>
        'value' in one ? [[JSON.stringify(one.value), one] as const] : [],
      ),
    );
    if (values.size > 1) {
      return {
        because: 'form',
        problem: 'It holds more than one JSON object. Send only the one.',
      };
    }
    return (
      [...values.values()][0] ??
      tries.at(-1) ?? {
        because: 'form',
        problem: 'It holds no complete and valid JSON object.',
      }
    );
  }

  #check(value: Readonly<Record<string, unknown>>): Reading<T> {
    const known = Object.keys(this.#shape.properties ?? {});
    const given = Object.keys(value);
    // The schema would drop all of it, and take what is left for an answer.
    if (given.length > 0 && !given.some((key) => known.includes(key))) {
      return {
        because: 'form',
        problem: `It has none of the fields asked for: ${known.join(', ')}.`,
      };
    }
    const checked = this.#format.schema.safeParse(value);
    return checked.success
      ? {value: checked.data}
      : {because: 'form', problem: z.prettifyError(checked.error)};
  }
}

const unusable = (
  {because, problem}: Readonly<{because: Unusable; problem: string}>,
  answers: number,
) =>
  new UnusableAnswer(
    because === 'refused' ? `${WORDS.refused} ${problem}` : WORDS[because],
    {because, answers},
  );

/** One typed answer from the visitor's model, corrected once if it has to be. */
export const askForStructured = <T>({
  session,
  name,
  schema,
  requests,
  ...question
}: Format<T> & Question<T>): Promise<T> =>
  new StructuredChat({session, name, schema, requests}).answer(question);
