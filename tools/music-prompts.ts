// What the site's music asks ElevenLabs for: four channels of instrumental music to
// work to, four track ideas each. tools/music-generate.ts makes takes of these, and
// Patrick keeps the best by ear in the studio (?view=music). New ideas start as
// 30-second sketches (--sketch), and the ones he keeps become full tracks.
//
// Every idea names its tempo and a key, D major or its relative B minor. The model
// doesn't always land the key, so tools/music-key.ts finds the real one and the
// headline's plucks follow it. Each idea leans on a different lead sound, so the
// four tracks a channel keeps don't blur together.
//
// Lo-fi and Ambient are the familiar picks; Chillstep and Deep house come from what
// Patrick works to (October 20, 2026). Artist names never go into a prompt: each
// idea describes the sound instead. Chillwave left the menu that day; its takes
// stay on disk, so it stays a channel here for --refresh.

export const CHANNELS = ['lofi', 'ambient', 'chillstep', 'house', 'chillwave'] as const;
export type Channel = (typeof CHANNELS)[number];

export type Idea = {
  id: string;
  channel: Channel;
  /** What this track is. The shared brief is added after it. */
  prompt: string;
  seconds: number;
};

/**
 * Said with every idea: what makes music good to work to. House builds slowly, as the
 * genre does; the rest never build. Chillstep keeps its drums and bass from the
 * first bars to the last: told only "no drops", it left them thin (Patrick, October 20).
 */
export function briefFor(channel: Channel) {
  return [
    'Instrumental only, with no vocals or vocal samples.',
    channel === 'house'
      ? 'Background music for focused work: steady and unobtrusive, with slow, gradual builds but no drops, breakdowns or solos.'
      : channel === 'chillstep'
        ? 'Background music for focused work: steady, with the drums and the heavy bass playing from the first bars to the last, and no build-ups, drops, breakdowns or solos.'
        : 'Background music for focused work: steady and unobtrusive, with no build-ups, drops, breakdowns or solos.',
    'It eases in over the first few seconds and ends softly.',
    'Warm, clean, modern mix.',
  ].join(' ');
}

export const IDEAS: readonly Idea[] = [
  {
    id: 'lofi-rhodes',
    channel: 'lofi',
    seconds: 180,
    prompt: 'Lo-fi hip hop at 84 BPM in D major. Dusty electric piano playing jazzy seventh chords, a round upright bass and relaxed boom-bap drums with a lazy swing. Soft vinyl crackle and a gentle tape wobble.',
  },
  {
    id: 'lofi-guitar',
    channel: 'lofi',
    seconds: 170,
    prompt: 'Lo-fi hip hop at 78 BPM in B minor. A mellow nylon-string guitar loop over soft, brushed drums and a warm sub bass, with light tape saturation and a faint room ambience.',
  },
  {
    id: 'lofi-vibes',
    channel: 'lofi',
    seconds: 185,
    prompt: 'Lo-fi jazz hop at 86 BPM in D major. Felt piano chords with a few soft vibraphone phrases, a muted kick and rimshot groove, a walking bass and warm vinyl texture.',
  },
  {
    id: 'lofi-synth',
    channel: 'lofi',
    seconds: 175,
    prompt: 'Lo-fi beats at 82 BPM in B minor. Warm analog synth chords that breathe with a soft kick, a simple plucked bass, quiet hi-hats and a dreamy late-night feel.',
  },
  {
    id: 'ambient-pads',
    channel: 'ambient',
    seconds: 200,
    prompt: 'Ambient at 60 BPM in D major. Slow, evolving warm synth pads with distant piano notes in a long reverb. No drums. Spacious and calm.',
  },
  {
    id: 'ambient-piano',
    channel: 'ambient',
    seconds: 190,
    prompt: 'Ambient piano at 66 BPM in B minor. Soft, tape-warped piano phrases with plenty of space between them, over a gentle bed of air and texture. No drums.',
  },
  {
    id: 'ambient-bells',
    channel: 'ambient',
    seconds: 210,
    prompt: 'Ambient drone at 60 BPM in D major. Warm sustained tones that move slowly between chords, with the occasional soft bell or celesta note. No drums. Deep and quiet.',
  },
  {
    id: 'ambient-pulse',
    channel: 'ambient',
    seconds: 190,
    prompt: 'Minimal ambient electronica at 70 BPM in B minor. A faint soft pulse with no kick, glassy plucked synths, slow pads and a calm, focused mood.',
  },
  {
    id: 'chillstep-piano',
    channel: 'chillstep',
    seconds: 190,
    prompt: 'Chillstep at 70 BPM, half time, in B minor. Punchy half-time drums all the way through: a deep kick, a big snare with a long reverb on the third beat and crisp, shuffling hi-hats with rolls. A heavy, warm sub bass with a slow, melodic wobble fills the low end. Emotional piano chords and a simple piano melody over lush pads. Cinematic and calm.',
  },
  {
    id: 'chillstep-bells',
    channel: 'chillstep',
    seconds: 185,
    prompt: 'Chillstep at 72 BPM, half time, in D major. Glassy bells and soft plucked synths in a long echo, a warm, slowly wobbling sub bass, gentle half-time drums and airy pads. Like snow falling at night.',
  },
  {
    id: 'chillstep-guitar',
    channel: 'chillstep',
    seconds: 185,
    prompt: 'Melodic chillstep at 70 BPM, half time, in D major. Punchy half-time drums all the way through: a deep kick, a big snare with a long reverb on the third beat and crisp, shuffling hi-hats. A heavy, round sub bass with a slow wobble under a clean, reverb-drenched electric guitar melody and wide, slow-moving pads. Hopeful and spacious.',
  },
  {
    id: 'chillstep-strings',
    channel: 'chillstep',
    seconds: 190,
    prompt: 'Atmospheric chillstep at 68 BPM, half time, in B minor. Punchy half-time drums all the way through: a deep kick, a big snare with a long reverb on the third beat and crisp hi-hats. A deep, heavy sub bass with a slow wobble under slow strings, warm analog pads and shimmering textures. Vast and peaceful.',
  },
  {
    id: 'house-organic',
    channel: 'house',
    seconds: 200,
    prompt: 'Organic deep house at 120 BPM in D major. A warm, round kick and soft shuffled percussion, a gently rolling bassline, felt piano chords, airy strings and a simple melody on a soft pluck. Sunlit and calm.',
  },
  {
    id: 'house-melodic',
    channel: 'house',
    seconds: 200,
    prompt: 'Melodic deep house at 122 BPM in B minor. A soft four-on-the-floor kick, a warm sub bassline, a looping pluck arpeggio through a long delay, lush evolving pads and emotional chords. A steady, hypnotic night-drive feeling.',
  },
  {
    id: 'house-textured',
    channel: 'house',
    seconds: 200,
    prompt: 'Melancholic downtempo house at 118 BPM in D major. A muffled kick, crackling textures and outdoor air, soft piano phrases and warm, slightly detuned synth chords. Like a live set outdoors at dusk.',
  },
  {
    id: 'house-deep',
    channel: 'house',
    seconds: 200,
    prompt: 'Atmospheric deep house at 120 BPM in B minor. A deep, steady groove with a soft kick and rimshots, a dark rolling bassline, wide misty pads and distant chords. Moody but never aggressive.',
  },
];
