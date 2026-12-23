import {createFileRoute, useNavigate} from '@tanstack/react-router';
import {z} from 'zod';

import {stockQuery} from '#/features/catalog/queries/use-stock-suspense-query';
import {ATTACK_IDS} from '#/features/raid/data/attacks';
import {RaidRoom} from '#/features/raid/views/raid-room';

const SearchSchema = z.object({
  attack: z.enum(ATTACK_IDS).optional().catch(undefined),
});

export const Route = createFileRoute('/_site/rob-the-shop')({
  validateSearch: SearchSchema,
  loader: ({context}) =>
    context.queryClient.query({...stockQuery, staleTime: 'static'}),
  head: () => ({meta: [{title: 'Rob the shop | Meridian'}]}),
  component: RobTheShopPage,
});

function RobTheShopPage() {
  const {attack = 'empty'} = Route.useSearch();
  const navigate = useNavigate({from: Route.fullPath});

  return (
    <RaidRoom
      attack={attack}
      onPick={(next) =>
        void navigate({
          search: {attack: next},
          replace: true,
          resetScroll: false,
        })
      }
    />
  );
}
