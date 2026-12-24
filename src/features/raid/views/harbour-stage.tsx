import type {FC, ReactNode} from 'react';
import type {SceneState} from '#/features/raid/drawings/harbour-view';

import {useEffect, useRef} from 'react';

import {HarbourScene} from '#/features/raid/drawings/harbour-scene';

type HarbourFrameProps = Readonly<{
  /** What stands over the sky, and what stands over the water. */
  top?: ReactNode;
  children: ReactNode;
  /** The picture, behind all of it. */
  picture?: ReactNode;
}>;

/**
 * The night in which the harbour lies. Its sky and its water are there before
 * the picture is drawn, so that this is no jump.
 */
export const HarbourFrame: FC<HarbourFrameProps> = ({
  top,
  children,
  picture,
}) => (
  <div className="dark relative -mx-4.5 flex min-h-[34rem] flex-col justify-between gap-6 overflow-hidden bg-background bg-linear-to-b from-background from-40% via-secondary/70 via-41% to-background to-85% p-4.5 text-foreground md:mx-0 md:rounded-xl @3xl/page:min-h-[min(44rem,78svh)] @3xl/page:p-8">
    {picture}
    <div className="relative">{top}</div>
    <div className="relative">{children}</div>
  </div>
);

type HarbourStageProps = Omit<HarbourFrameProps, 'picture'> &
  Readonly<{
    /** Hands over the picture once it is there, and null when it goes. */
    onScene: (scene: HarbourScene | null) => void;
    state: SceneState;
    /** The first defence that the chosen attack meets. */
    from: number;
  }>;

/** The picture, with the page's own words over it. It is always night there. */
export const HarbourStage: FC<HarbourStageProps> = ({
  onScene,
  state,
  from,
  top,
  children,
}) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<HarbourScene>(null);
  const first = useRef(from);

  useEffect(() => {
    try {
      scene.current = new HarbourScene(canvas.current!, first.current);
    } catch (error) {
      // The words and the list of defences tell the same without it.
      console.warn('The harbour cannot be drawn:', error);
    }
    onScene(scene.current);
    return () => {
      scene.current?.close();
      scene.current = null;
      onScene(null);
    };
  }, [onScene]);

  useEffect(() => scene.current?.show(state), [state]);

  return (
    <HarbourFrame
      top={top}
      picture={
        <canvas
          ref={canvas}
          aria-hidden="true"
          className="absolute inset-0 size-full"
        />
      }
    >
      {children}
    </HarbourFrame>
  );
};
