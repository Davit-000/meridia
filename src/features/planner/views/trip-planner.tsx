import type {FC} from 'react';

import {useRef} from 'react';

import {useMapShow} from '#/features/planner/hooks/use-map-show';
import {usePlannerScreen} from '#/features/planner/hooks/use-planner-screen';
import {PlannerDetails} from '#/features/planner/views/planner-details';
import {PlannerPanel} from '#/features/planner/views/planner-panel';
import {LightNote} from '#/features/trips/views/light-note';
import {StopsTable} from '#/features/trips/views/stops-table';
import {TripStage} from '#/features/trips/views/trip-stage';
import {usePanelFocus} from '#/hooks/use-panel-focus';

/**
 * A real path on its map, and an AI that plans a kit for it. The map shows how
 * the plan comes about.
 */
export const TripPlanner: FC = () => {
  const screen = usePlannerScreen();
  const {place, days, conditions, noForecast, shown, working} = screen;
  const map = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const {plan, skip, note, ...show} = useMapShow({
    map,
    trip: place,
    conditions,
    run: shown,
  });

  const part = shown ? (plan ? 'kit' : 'run') : 'trip';
  usePanelFocus(panel, part, part === 'trip');

  return (
    <div className="flex flex-col gap-10">
      <TripStage
        map={map}
        panel={panel}
        trip={place}
        title={`Watch an AI pack for ${place.called}`}
        lead="Your own AI, such as ChatGPT, Claude or Gemini, picks the kit. The shop checks it against the forecast. Meridian pays $0 and holds no AI key."
        weather={conditions}
        weatherLate={!conditions && !noForecast}
        show={{...show, note: note ? <LightNote {...note} /> : null}}
        busy={working}
        onChoose={screen.choose}
        panelLabel="Your trip"
      >
        <PlannerPanel screen={screen} plan={plan} onSkip={skip} />
      </TripStage>

      <div className="grid items-start gap-x-10 gap-y-7 @5xl/page:grid-cols-2">
        <PlannerDetails screen={screen} plan={plan} />
        <StopsTable
          trip={place}
          days={days}
          conditions={conditions}
          failed={noForecast}
          onRetry={screen.readForecast}
        />
      </div>
    </div>
  );
};
