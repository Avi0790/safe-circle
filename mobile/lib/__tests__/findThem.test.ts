// "Find them" compass maths (lib/findThem.ts).
import { approachAngle, bearingDeg, directionOf, distanceMeters, relativeDeg } from '@/lib/findThem';

const jonesboro = { latitude: 35.8423, longitude: -90.7043 };

describe('find them: distance and bearing', () => {
  it('measures about 111 km for one degree of latitude', () => {
    const d = distanceMeters({ latitude: 0, longitude: 0 }, { latitude: 1, longitude: 0 });
    expect(d).toBeGreaterThan(110_000);
    expect(d).toBeLessThan(112_500);
  });

  it('is zero to yourself', () => {
    expect(distanceMeters(jonesboro, jonesboro)).toBe(0);
  });

  it('points north, east, south and west', () => {
    const near = (lat: number, lon: number) => ({ latitude: jonesboro.latitude + lat, longitude: jonesboro.longitude + lon });
    expect(bearingDeg(jonesboro, near(0.01, 0))).toBeCloseTo(0, 0);
    expect(bearingDeg(jonesboro, near(0, 0.01))).toBeCloseTo(90, 0);
    expect(bearingDeg(jonesboro, near(-0.01, 0))).toBeCloseTo(180, 0);
    expect(bearingDeg(jonesboro, near(0, -0.01))).toBeCloseTo(270, 0);
  });
});

describe('find them: which way to turn', () => {
  it('is relative to where the phone points, the short way round', () => {
    expect(relativeDeg(90, 0)).toBe(90); // east while facing north: turn right
    expect(relativeDeg(0, 90)).toBe(-90); // north while facing east: turn left
    expect(relativeDeg(10, 350)).toBe(20); // across north, not 340 the long way
    expect(relativeDeg(350, 10)).toBe(-20);
    expect(relativeDeg(180, 0)).toBe(-180);
  });

  it('says ahead, slightly, turn, or behind', () => {
    expect(directionOf(0)).toBe('ahead');
    expect(directionOf(-15)).toBe('ahead');
    expect(directionOf(30)).toBe('slight-right');
    expect(directionOf(-45)).toBe('slight-left');
    expect(directionOf(100)).toBe('right');
    expect(directionOf(-120)).toBe('left');
    expect(directionOf(170)).toBe('behind');
    expect(directionOf(-179)).toBe('behind');
  });

  it('turns the arrow the short way round between frames', () => {
    expect(approachAngle(350, 10, 0.5)).toBe(360); // halfway, through north
    expect(approachAngle(10, 350, 0.5)).toBe(0);
    expect(approachAngle(0, 90, 1)).toBe(90);
  });
});
