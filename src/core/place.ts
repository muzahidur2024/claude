import type { Place, Size } from './types.ts';

export interface Rect { x: number; y: number; width: number; height: number }
export interface Screen { id: number; workArea: Rect }

export const PET_WIDTH = 520;
export const CAT_PX: Record<Size, number> = { S: 150, M: 200, L: 260 };
export const petHeight = (size: Size): number => CAT_PX[size] + 210;
/** Closest the middle of the cat may get to the edge of its window. */
const EDGE: Record<Size, number> = { S: 78, M: 100, L: 125 };

const clamp = (v: number, lo: number, hi: number): number => Math.min(Math.max(v, lo), Math.max(lo, hi));

/**
 * Where the pet window goes, and where inside it the cat lives.
 * place.x is the middle of the cat, place.y the bottom of the window.
 */
export function layout(place: Place | undefined, screens: Screen[], primaryId: number, size: Size): { bounds: Rect; homeX: number } {
  const home = place && screens.find((s) => s.id === place.displayId);
  const wa = (home ?? screens.find((s) => s.id === primaryId) ?? screens[0]!).workArea;
  const height = petHeight(size), edge = EDGE[size];
  const catX = home ? clamp(place!.x, wa.x + edge, wa.x + wa.width - edge) : wa.x + wa.width - edge - 10;
  const bottom = home ? clamp(place!.y, wa.y + height, wa.y + wa.height) : wa.y + wa.height;
  const x = Math.round(clamp(catX - PET_WIDTH / 2, wa.x, wa.x + wa.width - PET_WIDTH));
  return { bounds: { x, y: Math.round(bottom - height), width: PET_WIDTH, height }, homeX: Math.round(catX - x) };
}
