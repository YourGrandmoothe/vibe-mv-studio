import type { LyricLine, StoryboardSpec } from '../../src/engine/types';
import lyricsData from './lyrics.json';

/**
 * Orbit Line (demo_starlight) — 100% Original Royalty-Free Showcase MV
 * Demonstrates the 5 Director Quality Gates, src/primitives/ building blocks,
 * and the built-in `starlight` VibePreset across 6 causal 320x180 pixel scenes.
 */
export const DEMO_STARLIGHT_STORYBOARD: StoryboardSpec = {
  qualityProfile: 'v3',
  castNotes: 'A short-haired traveler in a cyan jacket and headphones meets a long-haired companion in a rose coat; warm skin, visible eyes and hopeful expressions.',
  slug: 'demo_starlight',
  compositionId: 'DemoStarlightMV',
  title: 'Orbit Line',
  subtitle: 'ORIGINAL PIXEL DEMO',
  coreMotif:
    'A single luminous cyan-to-rose starlight orbit thread rising above a dark sea, pulling twin magnetic planets together, splitting through butterfly wings, spiraling into a reaching palm, blasting open a cloud-framed light gate, and uniting two travelers beneath the aurora.',
  vibePreset: 'starlight',
  bpm: 110,
  fps: 60,
  width: 1920,
  height: 1080,
  durationSec: 22.0,
  audioFile: 'audio/demo_starlight/demo_beat.wav',
  scenes: [
    {
      id: 'scene01_orbit_rise',
      index: 1,
      title: 'Act 1 · Orbit Thread Awakens',
      startSec: 0.0,
      endSec: 3.6,
      styleTag: 'AURORA SEA + LONE TRAVELER + RISING THREAD',
      mood: 'dreamy',
      transition: 'smooth',
      beatNote: 'Establish coreMotif: luminous orbit thread rises from horizon behind lone traveler over shimmering tide.',
      characterAction: 'Look up and trace the rising thread',
      lyricAnchor: 'A silver orbit thread wakes above the quiet tide',
      concreteAction:
        'A lone back-facing traveler stands at the water edge while the cyan-rose orbit thread ignites upward across the aurora sky and shimmers in the ocean reflection.',
      visualCheck:
        'Lone traveler overlooking shimmering night water with a bright diagonal starlight thread rising into the aurora.',
      palette: ['#050816', '#38BDF8', '#F472B6', '#FDE68A'],
      keyframeSec: 2.0,
    },
    {
      id: 'scene02_twin_magnets',
      index: 2,
      title: 'Act 2 · Twin Magnetic Worlds',
      startSec: 3.6,
      endSec: 7.2,
      styleTag: 'DUAL PLANET CORES + MAGNETIC FIELD ARCS',
      mood: 'cold',
      transition: 'cut',
      beatNote: 'Two luminous opposite-color planets drift inward as pulsing magnetic arcs bind them together.',
      characterAction: 'Bring two magnetic worlds together',
      lyricAnchor: 'Two magnetic worlds pull tight across the dark',
      concreteAction:
        'Left cyan planet and right rose planet pull closer across deep space while five glowing magnetic arcs snap taut between their cores on every kick.',
      visualCheck:
        'Two bright contrasting planets pulling inward with glowing curved magnetic field arcs connecting them.',
      palette: ['#050816', '#38BDF8', '#F472B6'],
      keyframeSec: 5.5,
    },
    {
      id: 'scene03_wing_split',
      index: 3,
      title: 'Act 3 · Butterfly Splits the Timeline',
      startSec: 7.2,
      endSec: 10.8,
      styleTag: 'HERO PIXEL BUTTERFLY + DIVERGING ORBIT LINES',
      mood: 'surreal',
      transition: 'glitch',
      beatNote: 'Hero butterfly flaps dead-center, cleaving the single orbit thread into branching parallel star trails.',
      characterAction: 'Follow the butterfly branching the thread',
      lyricAnchor: 'One butterfly wingbeat splits the glowing timeline',
      concreteAction:
        'A large flapping cyan-and-rose pixel butterfly occupies center frame, cleaving the incoming orbit thread into five glowing fan-shaped diverging timelines.',
      visualCheck:
        'Large glowing pixel butterfly flapping in center with multiple bright starlight trajectories fanning outward behind it.',
      palette: ['#070B22', '#38BDF8', '#F472B6', '#FDE68A'],
      keyframeSec: 9.0,
    },
    {
      id: 'scene04_catch_star',
      index: 4,
      title: 'Act 4 · Catch the Falling Star',
      startSec: 10.8,
      endSec: 14.4,
      styleTag: 'CLOSE-UP REACHING HAND + AURORA STAR BURST',
      mood: 'warm',
      transition: 'flash',
      intensityBoost: 0.45,
      beatNote: 'The traveler’s palm reaches upward to catch the converging starlight core with concentric beat rings.',
      characterAction: 'Reach out to catch a falling star',
      lyricAnchor: 'I reach into the drift and catch your falling star',
      concreteAction:
        'An articulated close-up warm-skinned hand rises from bottom-left as the orbit thread spirals into a bright golden-cyan star core right above the open palm.',
      visualCheck:
        'Close-up open warm-skinned hand reaching upward toward a glowing falling star surrounded by expanding luminous rings.',
      palette: ['#060B1E', '#38BDF8', '#FDE68A', '#F472B6'],
      keyframeSec: 12.6,
    },
    {
      id: 'scene05_cloud_gate',
      index: 5,
      title: 'Act 5 · Break the Storm Clouds Open',
      startSec: 14.4,
      endSec: 18.4,
      styleTag: 'CLIMAX LIGHT PORTAL + PARTING CLOUDS + BEAMS',
      mood: 'climax',
      transition: 'flash',
      intensityBoost: 0.9,
      beatNote: 'Peak beat drop: dark storm clouds part left and right as a radiant archway bursts open with soaring orbit beams.',
      characterAction: 'Walk through the opening cloud gate',
      lyricAnchor: 'Break the storm clouds open — step into the light',
      concreteAction:
        'Layered storm clouds split apart toward both frame edges as a towering golden-white light portal opens center stage and converged starlight threads surge skyward.',
      visualCheck:
        'Radiant glowing archway bursting open between parting dark storm clouds with upward beams of starlight.',
      palette: ['#050816', '#38BDF8', '#FDE68A', '#FFFFFF'],
      keyframeSec: 16.4,
    },
    {
      id: 'scene06_reunion_dome',
      index: 6,
      title: 'Act 6 · Beneath One Orbit Line',
      startSec: 18.4,
      endSec: 22.0,
      styleTag: 'REUNITED TRAVELERS + AURORA ARCH',
      mood: 'dreamy',
      transition: 'smooth',
      beatNote: 'Resolution: two travelers stand reunited under a glowing aurora orbit arch.',
      characterAction: 'Wave to a companion beneath the joined orbit',
      lyricAnchor: 'Two shadows meet at last beneath one orbit line',
      concreteAction:
        'Two facing travelers stand close together above the calm shimmering sea while the unified cyan-rose orbit thread forms a glowing arch overhead.',
      visualCheck:
        'Two travelers standing together above calm starlit water beneath a luminous arched orbit line.',
      palette: ['#050816', '#38BDF8', '#F472B6', '#FDE68A'],
      keyframeSec: 19.6,
    },
  ],
  lyrics: lyricsData as LyricLine[],
  keyframes: [
    { filename: '01_orbit_rise.png', timeSec: 2.0, label: 'Act 1 · Orbit Thread Awakens' },
    { filename: '02_twin_magnets.png', timeSec: 5.5, label: 'Act 2 · Twin Magnetic Worlds' },
    { filename: '03_wing_split.png', timeSec: 9.0, label: 'Act 3 · Butterfly Splits the Timeline' },
    { filename: '04_catch_star.png', timeSec: 12.6, label: 'Act 4 · Catch the Falling Star' },
    { filename: '05_cloud_gate.png', timeSec: 16.4, label: 'Act 5 · Break the Storm Clouds Open' },
    { filename: '06_reunion_dome.png', timeSec: 19.6, label: 'Act 6 · Beneath One Orbit Line' },
  ],
};
