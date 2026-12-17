import type { SongConfig } from '../src/engine/types';
import { demoStarlightSong } from './demo_starlight';

/**
 * Central song registry.
 * Add each local song composition here.
 */
export const SONGS: readonly SongConfig[] = [
  demoStarlightSong,
];

export function getSongBySlug(slug: string): SongConfig | undefined {
  return SONGS.find((s) => s.slug === slug);
}
