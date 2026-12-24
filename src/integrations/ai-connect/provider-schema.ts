import type {JsonSchema} from '@tensorpass/aiconnect';

import {z} from 'zod';

type Node = z.core.JSONSchema.BaseSchema;

/** Zod's own limits for a whole number. Nobody has to be told of them. */
const isGiven = (limit: number | undefined): limit is number =>
  limit !== undefined && Math.abs(limit) < Number.MAX_SAFE_INTEGER;

const rangeOf = (
  {least, most}: Readonly<{least?: number; most?: number}>,
  unit = '',
) => {
  const [from, to] = [isGiven(least), isGiven(most)];
  if (from && to) return `${least} to ${most}${unit}.`;
  if (to) return `At most ${most}${unit}.`;
  return from ? `At least ${least}${unit}.` : undefined;
};

/** The limits of one part, for a model to read. */
const limitsOf = (node: Node) =>
  node.type === 'array'
    ? rangeOf({least: node.minItems, most: node.maxItems}, ' entries')
    : node.type === 'string'
      ? rangeOf({most: node.maxLength}, ' characters')
      : rangeOf({least: node.minimum, most: node.maximum});

const partOf = (node: Node): JsonSchema => {
  const about = [node.description?.replace(/[^.!?]$/, '$&.'), limitsOf(node)]
    .filter(Boolean)
    .join(' ');
  const options = node.anyOf ?? node.oneOf;
  return {
    ...(node.type && {type: node.type}),
    ...(about && {description: about}),
    ...(node.enum && {enum: node.enum}),
    ...(node.const !== undefined && {const: node.const}),
    ...(options && {anyOf: options.map((one) => partOf(one))}),
    ...(node.items && {items: partOf(node.items as Node)}),
    ...(node.properties && {
      properties: Object.fromEntries(
        Object.entries(node.properties).map(([name, part]) => [
          name,
          partOf(part as Node),
        ]),
      ),
      required: node.required ?? [],
      additionalProperties: false,
    }),
  };
};

/**
 * The shape of an answer as each provider takes it. Claude refuses a request
 * whose schema limits a number or the length of a list, so limits are words
 * here. Whoever reads the answer has to check them.
 */
export const providerSchema = (schema: z.ZodType): JsonSchema =>
  partOf(z.toJSONSchema(schema, {io: 'input'}));
