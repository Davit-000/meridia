import type {ProviderSession} from '@tensorpass/aiconnect';

import {expect, it} from 'vitest';

import {duelSheet} from '#/features/duel/utils/duel-sheet';
import {packWithAi} from '#/features/duel/utils/pack-with-ai';
import {duelKitFor} from '#/features/scripted-demo/utils/scripted-duel';

it('says nothing of the cold before the visitor has seen it', () => {
  const sheet = JSON.stringify(duelSheet('aragats', false));

  expect(sheet).not.toContain('degreesC');
  expect(sheet).not.toContain('-14.6');
  expect(sheet).not.toContain('2021');
  expect(JSON.stringify(duelSheet('aragats', true))).toContain(
    '"degreesC":-14.6',
  );
});

/** A model that gives these answers, one after another. */
const answering = (...answers: Array<ReadonlyArray<string>>) => {
  const asked: Array<string> = [];
  const session = {
    providerId: 'test',
    model: 'test',
    chat: async ({messages}) => {
      asked.push(JSON.stringify(messages));
      const kit = answers[asked.length - 1]!;
      return {
        message: {
          role: 'assistant',
          content: JSON.stringify({
            items: kit.map((slug) => ({slug, reason: 'Because.'})),
          }),
        },
        finishReason: 'stop',
        model: 'test',
      };
    },
  } as ProviderSession;
  return {session, asked};
};

const pack = (session: ProviderSession) =>
  packWithAi({
    session,
    place: 'aragats',
    nightIsKnown: false,
    signal: new AbortController().signal,
    onRequest: () => {},
  });

it('has a kit over the budget corrected once', async () => {
  const {session, asked} = answering(
    ['ridge-altimeter', 'pocket-seismograph'],
    ['ridge-altimeter'],
  );

  await expect(pack(session)).resolves.toMatchObject([
    {slug: 'ridge-altimeter'},
  ]);
  expect(asked[1]).toContain('over the budget of $500');
});

it('gives up after two requests', async () => {
  const tooDear = ['ridge-altimeter', 'pocket-seismograph'];
  const {session, asked} = answering(tooDear, tooDear, ['ridge-altimeter']);

  await expect(pack(session)).rejects.toThrow();
  expect(asked).toHaveLength(2);
});

it('lets the rules pack from the sheet alone', () => {
  const kit = (known: boolean) =>
    duelKitFor([
      {
        role: 'user',
        content: JSON.stringify(duelSheet('seven-sisters', known)),
      },
    ]).map(({slug}) => slug);

  // It works from 0 °C, and the night goes below.
  expect(kit(false)).toContain('clarity-tube');
  expect(kit(true)).not.toContain('clarity-tube');
});
