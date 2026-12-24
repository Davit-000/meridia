import {expect, it} from 'vitest';
import {z} from 'zod';

import {providerSchema} from '#/integrations/ai-connect/provider-schema';

it('says the limits in words', () => {
  const schema = z.object({
    units: z.number().int().min(1).max(3).describe('How many'),
    any: z.number().int(),
    notes: z.array(z.string().max(80)).max(4).describe('What to know.'),
    size: z.enum(['small', 'big']).optional(),
  });

  expect(providerSchema(schema)).toEqual({
    type: 'object',
    properties: {
      units: {type: 'integer', description: 'How many. 1 to 3.'},
      any: {type: 'integer'},
      notes: {
        type: 'array',
        description: 'What to know. At most 4 entries.',
        items: {type: 'string', description: 'At most 80 characters.'},
      },
      size: {type: 'string', enum: ['small', 'big']},
    },
    required: ['units', 'any', 'notes'],
    additionalProperties: false,
  });
});
