import type {FC} from 'react';

import {encode} from 'uqr';

/** Scanners need this many empty modules around the code. */
const QUIET = 4;

type QrCodeProps = Readonly<{text: string; label: string}>;

/**
 * Drawn in the page, so the text goes to no QR service. Dark on white in both
 * themes, since many scanners do not read it the other way round.
 */
export const QrCode: FC<QrCodeProps> = ({text, label}) => {
  const {data, size} = encode(text, {ecc: 'M', border: QUIET});
  const dark = data
    .flatMap((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : '')))
    .join('');

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className="w-full max-w-64 rounded-xl"
    >
      <rect width={size} height={size} fill="#fff" />
      <path d={dark} fill="#0a1c28" />
    </svg>
  );
};
