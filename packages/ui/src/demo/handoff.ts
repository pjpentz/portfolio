// A card's hero hands its current moment to the project page it opens, so the
// page's hero carries on from the same frame instead of starting over. One
// slot is enough: a visitor opens one card at a time. The handoff waits for
// its page however long the page takes to load, and the hero that takes it
// clears it once mounted.

type Handoff = { scene: string; time: number };

let pending: Handoff | null = null;

/** Called as a card is opened, with its scene's id and the frame it holds. */
export function handOff(scene: string, time: number) {
  pending = { scene, time };
}

/**
 * The time a card handed to this scene, or null. Reading doesn't clear it,
 * because React may run a state initializer twice; `clearHandoff` does, once
 * the hero has mounted.
 */
export function takeHandoff(scene: string): number | null {
  return pending && pending.scene === scene ? pending.time : null;
}

export function clearHandoff(scene: string) {
  if (pending?.scene === scene) pending = null;
}
