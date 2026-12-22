import { isToolError } from '@tensorpass/aiconnect';
import type { ChatTurn, ToolActivity } from '@tensorpass/aiconnect-react';
import type { Instrument } from '../catalog/instruments.ts';
import type { DocPage } from '../docs/pages.ts';
import type { DocHit } from '../docs/search.ts';
import { GET_DOC, GET_INSTRUMENT, SEARCH_CATALOG, SEARCH_DOCS } from './definitions.ts';

export interface InstrumentCard extends Instrument {
  kind: 'instrument';
}

export interface DocCard {
  kind: 'doc';
  slug: string;
  title: string;
  summary: string;
  body?: string;
}

export type ResultCard = InstrumentCard | DocCard;

function parseJson(result: string): unknown {
  try {
    return JSON.parse(result);
  } catch {
    return null;
  }
}

function isInstrument(value: unknown): value is Instrument {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const item = value as Partial<Instrument>;
  return typeof item.slug === 'string'
    && typeof item.name === 'string'
    && typeof item.price === 'number'
    && typeof item.summary === 'string'
    && typeof item.inStock === 'boolean';
}

function isDocHit(value: unknown): value is DocHit {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const item = value as Partial<DocHit>;
  return typeof item.slug === 'string' && typeof item.title === 'string' && typeof item.summary === 'string';
}

function isDocPage(value: unknown): value is DocPage {
  return isDocHit(value) && typeof (value as Partial<DocPage>).body === 'string';
}

function cardsFromActivity(activity: ToolActivity): ResultCard[] {
  if (!activity.result || isToolError(activity.result)) {
    return [];
  }
  const parsed = parseJson(activity.result);
  if (activity.call.name === SEARCH_CATALOG && Array.isArray(parsed)) {
    return parsed.filter(isInstrument).map((instrument) => ({ ...instrument, kind: 'instrument' }));
  }
  if (activity.call.name === GET_INSTRUMENT && isInstrument(parsed)) {
    return [{ ...parsed, kind: 'instrument' }];
  }
  if (activity.call.name === SEARCH_DOCS && Array.isArray(parsed)) {
    return parsed.filter(isDocHit).map((doc) => ({ ...doc, kind: 'doc' }));
  }
  if (activity.call.name === GET_DOC && isDocPage(parsed)) {
    return [{ kind: 'doc', slug: parsed.slug, title: parsed.title, summary: parsed.summary, body: parsed.body }];
  }
  return [];
}

function titleOf(card: ResultCard): string {
  return card.kind === 'instrument' ? card.name : card.title;
}

// Cards follow the tools, then keep the items the answer names. While the answer is still empty,
// every returned card stays visible so the visitor sees what the tools found.
export function cardsForTurn(turn: Pick<ChatTurn, 'answer' | 'tools'>): ResultCard[] {
  const found = new Map<string, ResultCard>();
  for (const activity of turn.tools) {
    for (const card of cardsFromActivity(activity)) {
      found.set(`${card.kind}:${card.slug}`, card);
    }
  }
  const cards = [...found.values()];
  const answer = turn.answer.trim().toLowerCase();
  if (!answer) {
    return cards;
  }
  const mentioned = cards
    .map((card) => ({ card, position: answer.indexOf(titleOf(card).toLowerCase()) }))
    .filter(({ position }) => position >= 0)
    .sort((a, b) => a.position - b.position)
    .map(({ card }) => card);
  return mentioned.length > 0 ? mentioned : cards;
}

export function toolFailed(result: string | null): boolean {
  return result !== null && isToolError(result);
}
