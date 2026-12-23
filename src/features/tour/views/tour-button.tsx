import type {FC} from 'react';

import {RouteIcon} from 'lucide-react';

import {Button} from '#/components/ui/button';
import {goToStep, useTourStep} from '#/features/tour/hooks/use-tour';

export const TourButton: FC = () => (
  <Button
    variant="link"
    // Keeps its place while the tour is on, so the page does not jump.
    disabled={useTourStep() !== null}
    className="h-auto self-start p-0 has-[>svg]:px-0"
    onClick={() => goToStep(0)}
  >
    <RouteIcon data-icon="inline-start" />
    New here? Take the tour in three steps
  </Button>
);
