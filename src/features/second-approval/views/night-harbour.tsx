import type {CSSProperties, FC, ReactNode} from 'react';
import type {LeadingLights} from '#/features/second-approval/drawings/leading-lights';

import {useEffect, useRef} from 'react';

import {createLightsRenderer} from '#/features/second-approval/drawings/leading-lights-renderer';
import {
  easeLights,
  placesOf,
} from '#/features/second-approval/drawings/leading-lights';
import {cn} from '#/utils/cn';

const FRAME_MS = 1000 / 30;
/** Enough for soft light, and a quarter of the work on a sharp phone screen. */
const MAX_DENSITY = 1.5;
/** Fewer pixels for a graphics chip that cannot keep up, and then the drawing. */
const MIN_DENSITY = 0.4;
const SLOW_MS = 70;
const SLOW_FRAMES = 12;

/** What the drawing without WebGL and the names of the lights follow. */
const styleOf = (scene: LeadingLights, horizon: number, aspect: number) => {
  const {first, second} = placesOf(scene.shift, horizon, aspect);
  const part = (value: number) => `${(value * 100).toFixed(2)}cqh`;
  return {
    '--horizon': part(horizon),
    '--first-x': part(first.x),
    '--first-y': part(first.y),
    '--second-x': part(second.x),
    '--second-y': part(second.y),
    '--second-lit': scene.second.toFixed(3),
    '--clear': scene.clear.toFixed(3),
    '--fog': scene.fog.toFixed(3),
  };
};

type NightHarbourProps = Readonly<{
  scene: LeadingLights;
  /** Where the sea begins, in parts of the height. */
  horizon: number;
  /** Whose light is whose, as the reader of this screen calls them. */
  names: Readonly<{first: string; second: string}>;
  className?: string;
  children?: ReactNode;
}>;

/**
 * The harbour with the two lights, behind `children`. It is a picture of what
 * the words beside it say, so screen readers do not get it.
 */
export const NightHarbour: FC<NightHarbourProps> = ({
  scene,
  horizon,
  names,
  className,
  children,
}) => {
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const target = useRef(scene);
  const redraw = useRef<() => void>(undefined);

  useEffect(() => {
    target.current = scene;
    redraw.current?.();
  }, [scene]);

  useEffect(() => {
    const box = frame.current;
    const picture = canvas.current;
    if (!box || !picture) return;
    let renderer = createLightsRenderer(picture);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    let shown = target.current;
    let last = performance.now();
    let request = 0;
    let density = Math.min(window.devicePixelRatio, MAX_DENSITY);
    let slowFrames = 0;

    const relieve = (ms: number) => {
      if (!renderer) return;
      slowFrames = ms > SLOW_MS ? slowFrames + 1 : 0;
      if (slowFrames < SLOW_FRAMES) return;
      slowFrames = 0;
      density /= 2;
      if (density > MIN_DENSITY) return;
      delete picture.dataset.drawn;
      renderer = null;
    };

    const draw = () => {
      const {clientWidth, clientHeight} = box;
      if (clientWidth === 0 || clientHeight === 0) return;
      const aspect = clientWidth / clientHeight;
      for (const [name, value] of Object.entries(
        styleOf(shown, horizon, aspect),
      )) {
        box.style.setProperty(name, value);
      }
      if (!renderer) return;
      const width = Math.round(clientWidth * density);
      const height = Math.round(clientHeight * density);
      if (picture.width !== width || picture.height !== height) {
        picture.width = width;
        picture.height = height;
      }
      renderer.draw(shown, horizon, still.matches ? 1000 : Date.now());
      picture.dataset.drawn = 'true';
    };

    const jump = () => {
      if (!still.matches) return;
      shown = target.current;
      draw();
    };
    // A hidden tab gets no frames, so it costs nothing.
    const tick = (now: number) => {
      request = requestAnimationFrame(tick);
      if (still.matches || now - last < FRAME_MS - 2) return;
      relieve(now - last);
      shown = easeLights(shown, target.current, Math.min(now - last, 100));
      last = now;
      draw();
    };

    // The plain shapes are there until the browser gives the graphics back.
    const lose = (event: Event) => {
      event.preventDefault();
      delete picture.dataset.drawn;
      renderer = null;
    };
    const restore = () => {
      renderer = createLightsRenderer(picture);
      draw();
    };

    redraw.current = jump;
    picture.addEventListener('webglcontextlost', lose);
    picture.addEventListener('webglcontextrestored', restore);
    const resized = new ResizeObserver(draw);
    resized.observe(box);
    still.addEventListener('change', jump);
    request = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(request);
      picture.removeEventListener('webglcontextlost', lose);
      picture.removeEventListener('webglcontextrestored', restore);
      still.removeEventListener('change', jump);
      resized.disconnect();
      redraw.current = undefined;
    };
  }, [horizon]);

  return (
    <div
      ref={frame}
      data-slot="night-harbour"
      style={styleOf(scene, horizon, 0.5) as CSSProperties}
      className={cn(
        'relative isolate overflow-hidden @container-[size]',
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-background"
      >
        <DrawnHarbour />
        <canvas
          ref={canvas}
          className="absolute inset-0 size-full opacity-0 transition-opacity duration-700 data-drawn:opacity-100"
        />
        <span className="absolute top-(--first-y) left-[calc(50%+var(--first-x)-1rem)] -translate-x-full -translate-y-1/2 text-sm font-semibold text-foreground">
          {names.first}
        </span>
        <span className="absolute top-(--second-y) left-[calc(50%+var(--second-x)+1rem)] -translate-y-1/2 text-sm font-semibold text-foreground opacity-[calc(0.55+0.45*var(--second-lit))]">
          {names.second}
        </span>
      </div>
      {children}
    </div>
  );
};

/** The same harbour from plain shapes, until the canvas has drawn or without it. */
const DrawnHarbour: FC = () => (
  <>
    <div className="absolute inset-x-0 top-0 h-(--horizon) bg-linear-to-b from-background to-secondary" />
    <div className="absolute inset-x-0 top-(--horizon) bottom-0 bg-linear-to-b from-muted to-background" />
    <div className="absolute top-(--horizon) bottom-0 left-[calc(50%+var(--first-x))] w-[14cqh] -translate-x-1/2 bg-linear-to-b from-lamp to-transparent opacity-[calc(0.7*var(--clear))] [clip-path:polygon(44%_0,56%_0,100%_100%,0_100%)]" />
    <div className="absolute top-(--horizon) left-[calc(50%+var(--first-x))] h-[40cqh] w-[1.4cqh] -translate-x-1/2 bg-linear-to-b from-primary to-transparent opacity-60" />
    <div className="absolute top-(--horizon) left-[calc(50%+var(--second-x))] h-[40cqh] w-[1.4cqh] -translate-x-1/2 bg-linear-to-b from-lamp to-transparent opacity-[calc(0.6*var(--second-lit))]" />
    <div className="absolute top-(--first-y) left-[calc(50%+var(--first-x))] size-[1.8cqh] -translate-1/2 rounded-full bg-primary shadow-[0_0_4cqh_1cqh] shadow-primary/60" />
    <div className="absolute top-(--second-y) left-[calc(50%+var(--second-x))] size-[1.8cqh] -translate-1/2 rounded-full bg-lamp opacity-(--second-lit) shadow-[0_0_4cqh_1cqh] shadow-lamp/60" />
    <div className="absolute inset-0 bg-muted-foreground opacity-[calc(0.25*var(--fog))]" />
  </>
);
