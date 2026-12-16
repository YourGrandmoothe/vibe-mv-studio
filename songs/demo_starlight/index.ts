import type { BeatGrid, LyricLine, SongConfig } from '../../src/engine/types';
import beatsData from './beats.json';
import lyricsData from './lyrics.json';
import { renderDemoStarlightScene } from './scenes';
import { DEMO_STARLIGHT_STORYBOARD } from './storyboard';

export const demoStarlightSong: SongConfig = {
  slug: DEMO_STARLIGHT_STORYBOARD.slug,
  compositionId: DEMO_STARLIGHT_STORYBOARD.compositionId,
  storyboard: DEMO_STARLIGHT_STORYBOARD,
  beats: beatsData as BeatGrid,
  lyrics: lyricsData as LyricLine[],
  renderScene: renderDemoStarlightScene,
};
