import { describe, expect, it } from 'vitest';
import { layout, PET_WIDTH, petHeight, type Screen } from '../src/core/place.ts';

const one: Screen = { id: 1, workArea: { x: 0, y: 0, width: 1920, height: 1040 } };
const two: Screen = { id: 2, workArea: { x: -1280, y: 100, width: 1280, height: 984 } };
const cat = (l: ReturnType<typeof layout>): number => l.bounds.x + l.homeX;

describe('place', () => {
  it('starts bottom right, just above the taskbar', () => {
    const l = layout(undefined, [one, two], 1, 'M');
    expect(l.bounds.y + l.bounds.height).toBe(1040);
    expect(l.bounds.x + l.bounds.width).toBe(1920);
    expect(cat(l)).toBeGreaterThan(1750);
  });
  it('remembers place and monitor', () => {
    const l = layout({ x: -700, y: 800, displayId: 2 }, [one, two], 1, 'M');
    expect(cat(l)).toBe(-700); expect(l.bounds.y + l.bounds.height).toBe(800);
  });
  it('comes home when that monitor is gone', () => {
    expect(layout({ x: -700, y: 800, displayId: 2 }, [one], 1, 'M')).toEqual(layout(undefined, [one], 1, 'M'));
  });
  it('never leaves the screen, whatever was saved', () => {
    for (const size of ['S', 'M', 'L'] as const) for (const x of [-9999, 0, 960, 9999]) for (const y of [-9999, 500, 9999]) {
      const { bounds: b, homeX } = layout({ x, y, displayId: 1 }, [one], 1, size);
      expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.width).toBeLessThanOrEqual(1920);
      expect(b.y).toBeGreaterThanOrEqual(0); expect(b.y + b.height).toBeLessThanOrEqual(1040);
      expect(homeX).toBeGreaterThan(50); expect(homeX).toBeLessThan(PET_WIDTH - 50); expect(b.height).toBe(petHeight(size));
    }
  });
});
