/** How the chart is seen: the place in the middle, and the way to look at it. */
export type ChartView = Readonly<{
  x: number;
  y: number;
  zoom: number;
  /** Turns the chart, in radians. */
  yaw: number;
  /** 0 looks straight down on it, as on paper. */
  tilt: number;
  /** 0 is flat, 1 has the mountains at their height. */
  relief: number;
}>;

/** Where the place in the middle is drawn: the middle of the island. */
export const MIDDLE = {x: 425, y: 270};

/** From the eye to the middle, in the units of the chart. */
export const EYE_DISTANCE = 1150;

/** The chart as it is printed. Every point stays where it is. */
export const FLAT: ChartView = {...MIDDLE, zoom: 1, yaw: 0, tilt: 0, relief: 0};

/** Where a point of the island is drawn. The shader does the same sums. */
export const project = (view: ChartView, x: number, y: number, z: number) => {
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
