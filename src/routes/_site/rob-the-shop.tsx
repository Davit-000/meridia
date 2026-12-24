import {createFileRoute, useNavigate} from '@tanstack/react-router';
import {z} from 'zod';

import {stockQuery} from '#/features/catalog/queries/use-stock-query';
import {ATTACK_IDS} from '#/features/raid/data/attacks';
import {RaidRoom} from '#/features/raid/views/raid-room';
import {startReading} from '#/integrations/server-reading';
import {pageMeta} from '#/utils/page-meta';

const SearchSchema = z.object({
  attack: z.enum(ATTACK_IDS).optional().catch(undefined),
});

export const Route = createFileRoute('/_site/rob-the-shop')({
  validateSearch: SearchSchema,
  loader: ({context}) => startReading(context.queryClient, stockQuery),
  head: () => ({
    meta: pageMeta({
      title: 'Rob the shop',
      description:
        'Pick an attack and try to reserve a kit without the passkey it needs. It goes to the real server, and you see which check stops it.',
    }),
  }),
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
