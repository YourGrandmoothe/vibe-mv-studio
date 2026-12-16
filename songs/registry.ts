import type { SongConfig } from '../src/engine/types';
import { demoStarlightSong } from './demo_starlight';

/**
 * Central song registry.
 * Running `vibe-mv init <slug> --title "..."` automatically registers new songs here.
 */
export const SONGS: readonly SongConfig[] = [
  demoStarlightSong,
];

export function getSongBySlug(slug: string): SongConfig | undefined {
  return SONGS.find((s) => s.slug === slug);
}
