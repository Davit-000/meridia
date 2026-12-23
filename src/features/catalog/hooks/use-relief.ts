import type {RefObject} from 'react';
import type {ChartScene} from '#/features/catalog/utils/chart-scene';
import type {openReliefStage} from '#/features/catalog/utils/relief-stage';

import {useEffect, useRef} from 'react';

type Stage = NonNullable<ReturnType<typeof openReliefStage>>;

/** Raises the island out of the chart once its code is there. */
export const useRelief = (
  chart: RefObject<HTMLElement | null>,
  scene: ChartScene,
) => {
  const stage = useRef<Stage | null>(null);
  const latest = useRef(scene);

  useEffect(() => {
    let gone = false;
    const open = async () => {
      const {openReliefStage} =
        await import('#/features/catalog/utils/relief-stage');
      if (gone || !chart.current) return;
      const {matches: still} = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      );
      stage.current = openReliefStage(chart.current, still);
      stage.current?.show(latest.current);
    };
    // The page can be used before the island is there.
    const idle = setTimeout(() => void open(), 200);
    return () => {
      gone = true;
      clearTimeout(idle);
      stage.current?.close();
      stage.current = null;
    };
  }, [chart]);

  useEffect(() => {
    latest.current = scene;
    stage.current?.show(scene);
  }, [scene]);
};
