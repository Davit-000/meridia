import type {
  AssistantMessage,
  ChatMessage,
  ToolCall,
} from '@tensorpass/aiconnect';
import type {InstrumentFacts} from '#/features/shop-tools/schemas/tool-schemas';

import {TOOL, ToolResults} from '#/features/shop-tools/schemas/tool-schemas';

/** What the rules answer: words, or calls of tools. */
export type Reply = Pick<AssistantMessage, 'content' | 'toolCalls'>;

export const textOf = ({content}: ChatMessage): string =>
  typeof content === 'string'
    ? content
    : content.map((part) => (part.type === 'text' ? part.text : '')).join('\n');

/** Reads through the envelope AI Connect's guards seal a tool result in. */
const unsealed = (text: string) =>
  text.replace(/^<tool-result-[0-9a-f]+>\n|\n<\/tool-result-[0-9a-f]+>$/g, '');

export type Result = Readonly<{
  name: string;
  text: string;
  json: unknown;
}>;

const resultOf = (message: Extract<ChatMessage, {role: 'tool'}>): Result => {
  const text = unsealed(textOf(message));
  try {
    return {name: message.name, text, json: JSON.parse(text) as unknown};
  } catch {
    return {name: message.name, text, json: null};
  }
};

/** The question being answered and the results its tools gave so far. */
export class Round {
  readonly question: string;
  readonly results: Array<Result>;

  constructor(
    messages: Array<ChatMessage>,
    lastQuestion = messages.findLastIndex(({role}) => role === 'user'),
  ) {
    this.question = lastQuestion >= 0 ? textOf(messages[lastQuestion]!) : '';
    this.results = messages
      .slice(lastQuestion + 1)
      .filter((message) => message.role === 'tool')
      .map(resultOf);
  }

  result(name: string): Result | undefined {
    return this.results.findLast((result) => result.name === name);
  }

  get found(): Array<InstrumentFacts> {
    return (
      ToolResults.searchInstruments.safeParse(
        this.result(TOOL.searchInstruments)?.json,
      ).data?.instruments ?? []
    );
  }

  get failure(): string | null {
    const last = this.results.at(-1);
    return last?.text.startsWith('Tool error: ')
      ? last.text.slice('Tool error: '.length)
      : null;
  }
}

let calls = 0;

export const call = (name: string, args: object = {}): ToolCall => {
  calls += 1;
  return {
    id: `scripted-${Date.now().toString(36)}-${calls}`,
    name,
    arguments: {...args},
  };
};

export const ask = (...toolCalls: Array<ToolCall>): Reply => ({
  content: '',
  toolCalls,
});
export const say = (...paragraphs: Array<string>): Reply => ({
  content: paragraphs.join('\n\n'),
});
