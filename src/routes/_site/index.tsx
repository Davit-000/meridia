import {useEffect} from 'react';
import {
  createFileRoute,
  redirect,
  useLocation,
  useNavigate,
} from '@tanstack/react-router';

import {oldCatalogFilters} from '#/features/catalog/utils/old-catalog-filters';
import {GameScreen} from '#/features/duel/views/game-screen';
import {Doorways} from '#/features/tour/views/doorways';
import {TourButton} from '#/features/tour/views/tour-button';
import {pageMeta} from '#/utils/page-meta';

export const Route = createFileRoute('/_site/')({
  // The catalog was a part of this page, and its filters stood in the address.
  beforeLoad: ({location}) => {
    const search = oldCatalogFilters(location.search);
    if (search) throw redirect({to: '/catalog', search});
  },
  head: () => ({
    meta: pageMeta({
      title: 'Pack a kit against your own AI',
      description:
        'You each pack a kit for a real path. One past night tests both, and the shop counts the points. Your own AI plays, or fixed rules do.',
    }),
  }),
  component: HomePage,
});

/** Leads `/#catalog` to the catalog. Only the browser sees what follows a #. */
const useOldCatalogLink = () => {
  const isOld = useLocation({select: ({hash}) => hash === 'catalog'});
  const navigate = useNavigate();
  useEffect(() => {
    if (isOld) void navigate({to: '/catalog', replace: true});
  }, [isOld, navigate]);
};

function HomePage() {
  useOldCatalogLink();

  return (
    <>
      <GameScreen tour={<TourButton />} />
      <Doorways />
    </>
  );
}
