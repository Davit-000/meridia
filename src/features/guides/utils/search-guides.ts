import {GUIDES} from '#/features/guides/data/guides';
import {rank} from '#/utils/rank';

export const searchGuides = (query: string) =>
  rank(GUIDES, query, ({title, summary, steps}) => [
    {text: title, weight: 4},
    {text: summary, weight: 2},
    {text: steps.join(' '), weight: 1},
  ]);
