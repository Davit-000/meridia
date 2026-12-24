import {expect, it} from 'vitest';

import {jsonObjectsIn} from '#/integrations/ai-connect/json-in-text';

it.each([
  ['plain', '{"size": 4}'],
  ['in a fence', '```json\n{"size": 4}\n```'],
  ['after a sentence', 'Here is the plan you asked for:\n\n{"size": 4}'],
  ['before a sentence', '{"size": 4}\nTell me if you want another {size}.'],
  ['after a word in braces', 'I filled in {size} for you: {"size": 4}'],
  ['after its thoughts', '<think>Maybe {"size": 9}?</think>\n{"size": 4}'],
  ['after thoughts that never began', 'Maybe {"size": 9}.</think>{"size": 4}'],
])('finds the object %s', (_name, text) => {
  expect(jsonObjectsIn(text)).toEqual([{size: 4}]);
});

it('takes braces and quotes inside a text for what they are', () => {
  const value = {note: 'A } and a { and a "quote" \\'};

  expect(jsonObjectsIn(`So: ${JSON.stringify(value)}`)).toEqual([value]);
});

it('leaves out what is null, at any depth', () => {
  expect(
    jsonObjectsIn('{"a": null, "b": [null, {"c": null, "d": 1}]}'),
  ).toEqual([{b: [{d: 1}]}]);
});

it.each([
  ['no object', 'I would take the compass.'],
  ['one without an end', '{"items": [{"slug": "night-compass"}, {"slug": "cl'],
  ['one that is still a thought', '<think>Maybe {"size": 9}? Or'],
  ['one that is no JSON', "{'size': 4}"],
])('finds nothing in %s', (_name, text) => {
  expect(jsonObjectsIn(text)).toEqual([]);
});

it('gives each of several, so that nobody has to guess', () => {
  expect(jsonObjectsIn('{"size": 4} or rather {"size": 5}')).toEqual([
    {size: 4},
    {size: 5},
  ]);
});
