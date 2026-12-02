// The playback coordinator's queue as plain functions, so tests can run it
// without React. The queue holds the demos that want to play, oldest first.

export type PlaybackQueue = readonly string[];

/** A demo starts or stops wanting to play. A newcomer joins the back. */
export function setWanting(queue: PlaybackQueue, id: string, wants: boolean): PlaybackQueue {
  const has = queue.includes(id);
  if (wants === has) return queue;
  return wants ? [...queue, id] : queue.filter(other => other !== id);
}

/** The visitor pressed Play: the demo moves to the front and the last demo inside the limit drops behind it. */
export function moveToFront(queue: PlaybackQueue, id: string): PlaybackQueue {
  return queue[0] === id ? queue : [id, ...queue.filter(other => other !== id)];
}

/** Only a demo in the queue and within the limit may play. */
export function mayPlay(queue: PlaybackQueue, id: string, limit: number): boolean {
  const place = queue.indexOf(id);
  return place !== -1 && place < limit;
}
