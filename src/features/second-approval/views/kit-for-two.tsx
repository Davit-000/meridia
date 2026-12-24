import type {FC} from 'react';

import {useEffect} from 'react';
import {MonitorSmartphoneIcon} from 'lucide-react';

import {SectionCard} from '#/components/common/section-card';
import {Text} from '#/components/common/text';
import {Button} from '#/components/ui/button';
import {CLASS_KIT} from '#/features/second-approval/data/class-kit';
import {SECOND_PERSON_ABOVE_USD} from '#/features/reservations/utils/kit';
import {rehearse} from '#/features/second-approval/utils/request-window';
import {
  Rehearsal,
  RequestView,
} from '#/features/second-approval/views/harbour-window';
import {KitTable} from '#/features/reservations/views/kit-table';
import {ReserveKitButton} from '#/features/reservations/views/reserve-kit-button';
import {formatPrice} from '#/utils/format';

/** A kit above the limit to try the second approval with, or to rehearse it. */
export const KitForTwo: FC = () => {
  useEffect(() => {
    void RequestView.preload();
    void Rehearsal.preload();
  }, []);

  return (
    <SectionCard
      title="A kit that takes two people"
      description={`Three sets for a field class. It costs more than ${formatPrice(SECOND_PERSON_ABOVE_USD)}, so someone else has to approve it on their phone.`}
      footer={
        <div className="flex flex-col items-start gap-4">
          <ReserveKitButton items={CLASS_KIT} label="Reserve it with someone" />
          <Button variant="outline" onClick={() => rehearse(CLASS_KIT)}>
            <MonitorSmartphoneIcon data-icon="inline-start" />
            Rehearse both sides here
          </Button>
          <Text variant="small">
            The shop checks your passkey and asks the second person. The
            approval in between is AI Connect’s, good for this kit and for one
            use.
          </Text>
        </div>
      }
    >
      <KitTable items={CLASS_KIT} />
    </SectionCard>
  );
};
