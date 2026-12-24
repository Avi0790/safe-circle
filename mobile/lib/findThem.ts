// "Find them": which way to turn, and how far, to reach someone in your
// circle. The screen is app/(app)/find/[userId].tsx; this is the maths.

export type LatLng = { latitude: number; longitude: number };

const R = 6_371_000;
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** Straight-line distance in metres. */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Compass bearing from a to b: 0 = north, 90 = east. */
export function bearingDeg(a: LatLng, b: LatLng): number {
  const y = Math.sin(rad(b.longitude - a.longitude)) * Math.cos(rad(b.latitude));
  const x =
    Math.cos(rad(a.latitude)) * Math.sin(rad(b.latitude)) -
    Math.sin(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.cos(rad(b.longitude - a.longitude));
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

/** How far to turn from where the phone points: -180..180, negative = left. */
export function relativeDeg(bearing: number, heading: number): number {
  return ((((bearing - heading) % 360) + 540) % 360) - 180;
}

/** Facing them closely enough to call it "ahead". */
export const ALIGNED_DEG = 15;
/** Close enough that the arrow stops being useful. */
export const NEARBY_METERS = 15;

export type Direction = 'ahead' | 'slight-left' | 'slight-right' | 'left' | 'right' | 'behind';

export function directionOf(rel: number): Direction {
  const a = Math.abs(rel);
  if (a <= ALIGNED_DEG) return 'ahead';
  if (a <= 60) return rel < 0 ? 'slight-left' : 'slight-right';
  if (a <= 140) return rel < 0 ? 'left' : 'right';
  return 'behind';
}

export const DIRECTION_TEXT: Record<Direction, string> = {
  ahead: 'Straight ahead',
  'slight-left': 'Slightly to your left',
  'slight-right': 'Slightly to your right',
  left: 'Turn left',
  right: 'Turn right',
  behind: 'Behind you',
};

/** Shortest way round from one angle to another, for smooth turning. */
export function approachAngle(current: number, target: number, amount: number): number {
  const diff = ((((target - current) % 360) + 540) % 360) - 180;
  return current + diff * amount;
}
