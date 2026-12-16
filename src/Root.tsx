import React from 'react';
import { Composition } from 'remotion';
import { SONGS } from '../songs/registry';
import { MvComposition } from './engine/MvComposition';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {SONGS.map((song) => {
        const { storyboard } = song;
        const durationInFrames = Math.max(1, Math.round(storyboard.durationSec * storyboard.fps));
        return (
          <Composition
            key={song.compositionId}
            id={song.compositionId}
            component={MvComposition}
            durationInFrames={durationInFrames}
            fps={storyboard.fps}
            width={storyboard.width}
            height={storyboard.height}
            defaultProps={{ slug: song.slug }}
          />
        );
      })}
    </>
  );
};
