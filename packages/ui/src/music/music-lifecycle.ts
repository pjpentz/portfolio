// The music's one owner. Everything that can start or stop the music only says
// what it wants: Music on, playing the chosen genre, or off. The lifecycle moves the
// sessions and the audio thread toward that, and nothing else touches them.
//
//   - A session plays one genre. When what's wanted changes, the playing session
//     fades out and, if music is still wanted, a new one fades in, so a genre change
//     crossfades and Music stays on.
//   - A faded session is released (every voice it scheduled stopped, its nodes let
//     go) once the audio clock has passed its fade, never before.
//   - The audio thread wakes only from a click on Music (autoplay rules) and rests in
//     one place: when Music is off and no session is playing or still fading.
//   - Each timer belongs to the session that set it, so a late one can only finish
//     that session's own release. It can't start, stop or suspend anything else.
//
// No Web Audio here: music.ts makes the sound, and the tests use a fake, so every
// order of clicks, genre changes and page hides can be checked.

/** Seconds. Stopping fades the track over FADE_OUT, then the session's output, tails and all, over another. */
export const FADE_OUT = 0.3;
/** Seconds after a fade starts before its session is released; by then it is more than 80 dB down. */
export const RELEASE = 1.3;
/** How often a playing session schedules its next bars, in ms. */
export const SCHEDULE_EVERY = 40;
/**
 * Seconds a release check waits past RELEASE. The audio clock moves in steps of a
 * few milliseconds, so a check made exactly on time often finds it just short and
 * has to look again, which a background tab can delay by a second.
 */
const CLOCK_STEP = 0.02;

/** The sound the lifecycle drives: music.ts, or a fake in the tests. */
export interface MusicAudio<G extends string, S> {
  /** The audio clock, in seconds. */
  now(): number;
  /** Wakes the audio thread. Only ever called from a click on Music. */
  resume(): void;
  /** Lets the audio thread rest. */
  suspend(): void;
  /** Starts a session playing `genre`, fading in. */
  open(genre: G): S;
  /** Schedules the session's next bars. */
  schedule(session: S): void;
  /** Fades the session out: the track over FADE_OUT, then its output. */
  fade(session: S): void;
  /** Stops every voice the session scheduled and lets its nodes go. Its fade has finished. */
  release(session: S): void;
}

/** The page's timers, or a fake clock's in the tests. A release timer is never cleared: a late one finds nothing to do. */
export interface Timers {
  setTimeout(run: () => void, ms: number): number;
  setInterval(run: () => void, ms: number): number;
  clearInterval(id: number): void;
}

type Playing<G, S> = { id: number; genre: G; session: S; scheduler: number };
type Fading<S> = { session: S; releaseAt: number };

export class MusicLifecycle<G extends string, S, A extends MusicAudio<G, S> = MusicAudio<G, S>> {
  /** The sound, made on the first click on Music. */
  protected audio: A | null = null;
  private readonly makeAudio: () => A;
  private readonly timers: Timers;
  private readonly listeners = new Set<() => void>();
  private wanted = false;
  private genre: G;
  private playing: Playing<G, S> | null = null;
  private readonly fading = new Map<number, Fading<S>>();
  /** Whether the audio thread was last woken rather than rested. */
  private awake = false;
  private sessions = 0;

  constructor(makeAudio: () => A, timers: Timers, genre: G) {
    this.makeAudio = makeAudio;
    this.timers = timers;
    this.genre = genre;
  }

  /** Whether Music is on. */
  get on() { return this.wanted; }

  /** The session playing now; null while Music is off. */
  protected get current(): S | null { return this.playing?.session ?? null; }

  /** The genre Music plays when it's on. */
  get chosen(): G { return this.genre; }

  /** Readies the sound once it's made, before it first plays. */
  protected made(_audio: A) {}

  /** Hears Music turn on or off, or its genre change (for useSyncExternalStore). Returns the unsubscribe. */
  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  /** A click on Music: the only way music starts, and the only call that wakes the audio thread. */
  click(on: boolean) {
    if (on) {
      if (!this.audio) {
        this.audio = this.makeAudio();
        this.made(this.audio);
      }
      this.audio.resume();
      this.awake = true;
    }
    this.want(on);
  }

  /** Music off for any other reason: the page was hidden, or the lab's Cupcake ended. */
  stop() {
    this.want(false);
  }

  /** The genre Music plays. While it's on, the playing session crossfades into one of this genre. */
  setGenre(genre: G) {
    if (genre === this.genre) return;
    this.genre = genre;
    this.reconcile();
    this.listeners.forEach(listener => listener());
  }

  private want(on: boolean) {
    const changed = on !== this.wanted;
    this.wanted = on;
    this.reconcile();
    if (changed) this.listeners.forEach(listener => listener());
  }

  /** Moves the sessions and the audio thread toward what's wanted. */
  private reconcile() {
    const audio = this.audio;
    if (!audio) return; // nothing has played yet
    const want = this.wanted ? this.genre : null;
    if (this.playing && this.playing.genre !== want) {
      this.end(audio, this.playing);
      this.playing = null;
    }
    if (want !== null && !this.playing) this.playing = this.begin(audio, want);
    this.rest(audio);
  }

  private begin(audio: A, genre: G): Playing<G, S> {
    const id = ++this.sessions, session = audio.open(genre);
    // Scheduling belongs to this session: once it fades, a late tick does nothing.
    const scheduler = this.timers.setInterval(() => { if (this.playing?.id === id) audio.schedule(session); }, SCHEDULE_EVERY);
    audio.schedule(session);
    return { id, genre, session, scheduler };
  }

  private end(audio: A, { id, session, scheduler }: Playing<G, S>) {
    this.timers.clearInterval(scheduler);
    audio.fade(session);
    this.fading.set(id, { session, releaseAt: audio.now() + RELEASE });
    this.releaseLater(id, RELEASE + CLOCK_STEP);
  }

  private releaseLater(id: number, seconds: number) {
    this.timers.setTimeout(() => this.release(id), seconds * 1000);
  }

  /** Releases a faded session once the audio clock has passed its fade. */
  private release(id: number) {
    const audio = this.audio, fading = this.fading.get(id);
    if (!audio || !fading) return;
    // The audio clock can lag the page's (it starts a moment after a resume), and a
    // fade runs on the audio clock: wait for it, so the release never cuts the fade.
    const left = fading.releaseAt - audio.now();
    if (left > 0) {
      this.releaseLater(id, left + CLOCK_STEP);
      return;
    }
    this.fading.delete(id);
    audio.release(fading.session);
    this.rest(audio);
  }

  /** The one place the audio thread rests: Music off, and no session playing or still fading. */
  private rest(audio: A) {
    if (!this.awake || this.wanted || this.playing || this.fading.size > 0) return;
    this.awake = false;
    audio.suspend();
  }
}
