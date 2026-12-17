import React from 'react';
import { Audio, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { getSongBySlug } from '../../songs/registry';
import { resolveAspectSpec } from '../presets/aspects';
import { getVibePreset } from '../presets/vibes';
import { BeatFX, sampleBeatGrid } from './BeatFX';
import { clamp } from './pixelDraw';
import { RapSubtitle } from './RapSubtitle';
import type { LyricLine, SceneSpec } from './types';

export type MvCompositionProps = {
  slug: string;
};

function resolveActiveScene(scenes: readonly SceneSpec[], timeSec: number): SceneSpec {
  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i];
    if (timeSec >= s.startSec && timeSec < s.endSec) {
      return s;
    }
  }
  return scenes[scenes.length - 1];
}

function resolveLyricContext(
  lyrics: readonly LyricLine[],
  timeSec: number,
): { activeLyric: LyricLine | null; prevLyric: LyricLine | null } {
  for (let i = 0; i < lyrics.length; i++) {
    const l = lyrics[i];
    if (timeSec >= l.startSec && timeSec <= l.endSec) {
      return {
        activeLyric: l,
        prevLyric: i > 0 ? lyrics[i - 1] : null,
      };
    }
  }
  return { activeLyric: null, prevLyric: null };
}

/**
 * Generic data-driven Remotion composition for any registered SongConfig.
 * Receives JSON-serializable { slug } so multi-worker rendering preserves scene renderers.
 */
export const MvComposition: React.FC<MvCompositionProps> = ({ slug }) => {
  const frame = useCurrentFrame();
  const { fps, width: compWidth, height: compHeight } = useVideoConfig();
  const timeSec = frame / fps;

  const song = getSongBySlug(slug);
  if (!song) {
    return (
      <div
        style={{
          width: compWidth || 1920,
          height: compHeight || 1080,
          background: '#04060c',
          color: '#ff2a4b',
          padding: 60,
          fontSize: 36,
        }}
      >
        Song slug &quot;{slug}&quot; not found in songs/registry.ts
      </div>
    );
  }

  const { storyboard, beats, lyrics } = song;
  const aspect = resolveAspectSpec(storyboard.aspectRatio, storyboard.width, storyboard.height);
  const preset = storyboard.vibePreset ? getVibePreset(storyboard.vibePreset) : undefined;
  const mergedSubtitleTheme = preset
    ? { ...preset.subtitleTheme, ...storyboard.subtitleTheme }
    : storyboard.subtitleTheme;
  const mergedVibeFx = preset
    ? { ...preset.vibeFx, ...storyboard.vibeFx }
    : storyboard.vibeFx;

  const activeScene = resolveActiveScene(storyboard.scenes, timeSec);
  const { activeLyric, prevLyric } = resolveLyricContext(lyrics, timeSec);
  const beat = sampleBeatGrid(beats, timeSec);

  const sceneDurationSec = Math.max(0.1, activeScene.endSec - activeScene.startSec);
  const sceneTimeSec = Math.max(0, timeSec - activeScene.startSec);
  const sceneProgress = clamp(sceneTimeSec / sceneDurationSec, 0, 1);

  const transition = activeScene.transition ?? 'cut';
  let sceneCutPulse = 0;
  let transitionFlash = 0;
  if (activeScene.index > 1) {
    if (transition === 'cut' && sceneTimeSec < 0.08) {
      sceneCutPulse = clamp(1 - sceneTimeSec / 0.08, 0, 1);
    } else if (transition === 'glitch' && sceneTimeSec < 0.14) {
      sceneCutPulse = clamp(1 - sceneTimeSec / 0.14, 0, 1) * 1.15;
    } else if (transition === 'flash' && sceneTimeSec < 0.055) {
      transitionFlash = clamp(1 - sceneTimeSec / 0.055, 0, 1);
      sceneCutPulse = transitionFlash * 0.65;
    }
  }

  return (
    <div
      style={{
        position: 'relative',
        width: storyboard.width,
        height: storyboard.height,
        backgroundColor: '#04060c',
      }}
    >
      {storyboard.audioFile && (
        <Audio src={staticFile(storyboard.audioFile)} volume={1} />
      )}

      <BeatFX
        frame={frame}
        timeSec={timeSec}
        beat={beat}
        mood={activeScene.mood}
        sceneCutPulse={sceneCutPulse}
        transitionFlash={transitionFlash}
        intensityBoost={activeScene.intensityBoost ?? 0}
        width={storyboard.width}
        height={storyboard.height}
        vibeFx={mergedVibeFx}
      >
        {song.renderScene(activeScene.id, {
          timeSec,
          sceneTimeSec,
          sceneProgress,
          sceneDurationSec,
          frame,
          fps,
          width: storyboard.width,
          height: storyboard.height,
          logicalWidth: aspect.logicalWidth,
          logicalHeight: aspect.logicalHeight,
          aspectRatio: aspect.id,
          isPortrait: aspect.isPortrait,
          beat,
          storyboard,
          scene: activeScene,
          activeLyric,
        })}
      </BeatFX>

      {/* Bottom safe-zone karaoke subtitles sit cleanly outside beat shake */}
      {song.renderSubtitle ? song.renderSubtitle({ lyric: activeLyric, prevLyric, timeSec, beat, width: storyboard.width, height: storyboard.height, theme: mergedSubtitleTheme }) : <RapSubtitle
        lyric={activeLyric}
        prevLyric={prevLyric}
        timeSec={timeSec}
        beat={beat}
        width={storyboard.width}
        height={storyboard.height}
        theme={mergedSubtitleTheme}
      />}
    </div>
  );
};
