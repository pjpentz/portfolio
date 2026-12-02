// The shape of reference.json, written by focusee-import.ts and read by the studio.
// Times are export seconds; positions are points in the recorded screen area.

export type ReferencePoint = { x: number; y: number };

export type Reference = {
  source: { project: string; rawDuration: number; recordingScale: number; recordedArea: { width: number; height: number } };
  duration: number;
  /** Trimmed, sped-up pieces of the raw recording, laid end to end in the export. */
  segments: { rawStart: number; rawEnd: number; editStart: number; speed: number }[];
  springs: { camera: Spring; cursor: Spring };
  zooms: { start: number; end: number; scale: number; point: ReferencePoint }[];
  /** Mouse down at t, release at up; a release away from the press is a drag to `to`. */
  clicks: ({ t: number; up: number | null; cursor: string; to?: ReferencePoint } & ReferencePoint)[];
  keys: { t: number; key: string }[];
  cursorShapes: { t: number; cursor: string }[];
  /** [t, x, y], recorded only while the mouse moves. */
  moves: number[][];
};

export type Spring = { mass: number; stiffness: number; damping: number };
