import {FRAME} from '#/features/trips/data/map-frame';

/** How the map is seen: the place in the middle, and the way to look at it. */
export type MapView = Readonly<{
  x: number;
  y: number;
  zoom: number;
  /** Turns the map, in radians. */
  yaw: number;
  /** 0 looks straight down on it, as on paper. */
  tilt: number;
  /** 0 is flat, 1 has the mountains at their height. */
  relief: number;
}>;

/** Where the place in the middle is drawn. */
export const MIDDLE = {x: FRAME.width / 2, y: FRAME.height / 2};

/** From the eye to the middle, in the units of the drawing. */
export const EYE_DISTANCE = 1150;

/** The map as it is printed. Every point stays where it is. */
export const FLAT: MapView = {...MIDDLE, zoom: 1, yaw: 0, tilt: 0, relief: 0};

/** Where a point of the ground is drawn. The shader does the same sums. */
export const project = (view: MapView, x: number, y: number, z: number) => {
  const east = x - view.x;
  const south = y - view.y;
  const across = east * Math.cos(view.yaw) - south * Math.sin(view.yaw);
  const down = east * Math.sin(view.yaw) + south * Math.cos(view.yaw);
  const up = z * view.relief;
  const nearer = down * Math.sin(view.tilt) + up * Math.cos(view.tilt);
  const scale = (view.zoom * EYE_DISTANCE) / (EYE_DISTANCE - nearer);
  return {
    x: MIDDLE.x + across * scale,
    y:
      MIDDLE.y +
      (down * Math.cos(view.tilt) - up * Math.sin(view.tilt)) * scale,
    scale,
  };
};
