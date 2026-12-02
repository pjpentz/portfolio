import { BOARD, IMPORT } from './script.ts';

export type Category = 'Home' | 'Pricing' | 'Agents';

/** One GummyGrab capture: a PNG, plus the URL SVG the extension saved with it. */
export type Capture = {
  /** Capture timestamp, the screenshot ID in the filename. */
  id: string;
  category: Category;
  src: string;
  /** File sizes as Finder shows them. */
  png: string;
  svg: string;
};

/** Category IDs: the timestamp each section was created in the extension. */
const CATEGORY_ID: Record<Category, string> = { Home: '20261003163242064', Pricing: '20261004062330288', Agents: '20261004062502791' };

// Patrick's 12 captures, exported by tools/images.ts (see images.json). Literal
// URLs so both Vite apps bundle them.
const captures: Capture[] = [
  { id: '20261004062146989', category: 'Home', src: new URL('./assets/home-claude.avif', import.meta.url).href, png: '884 KB', svg: '138 bytes' },
  { id: '20261004062151638', category: 'Home', src: new URL('./assets/home-codex.avif', import.meta.url).href, png: '2.2 MB', svg: '129 bytes' },
  { id: '20261004062202878', category: 'Home', src: new URL('./assets/home-cursor.avif', import.meta.url).href, png: '1.8 MB', svg: '122 bytes' },
  { id: '20261004062222635', category: 'Home', src: new URL('./assets/home-v0.avif', import.meta.url).href, png: '505 KB', svg: '118 bytes' },
  { id: '20261004062336799', category: 'Pricing', src: new URL('./assets/pricing-claude.avif', import.meta.url).href, png: '303 KB', svg: '129 bytes' },
  { id: '20261004062345302', category: 'Pricing', src: new URL('./assets/pricing-chatgpt.avif', import.meta.url).href, png: '336 KB', svg: '131 bytes' },
  { id: '20261004062348610', category: 'Pricing', src: new URL('./assets/pricing-cursor.avif', import.meta.url).href, png: '587 KB', svg: '129 bytes' },
  { id: '20261004062351651', category: 'Pricing', src: new URL('./assets/pricing-replit.avif', import.meta.url).href, png: '437 KB', svg: '129 bytes' },
  { id: '20261004062504313', category: 'Agents', src: new URL('./assets/agents-claude.avif', import.meta.url).href, png: '384 KB', svg: '138 bytes' },
  { id: '20261004062509525', category: 'Agents', src: new URL('./assets/agents-chatgpt.avif', import.meta.url).href, png: '834 KB', svg: '128 bytes' },
  { id: '20261004062513865', category: 'Agents', src: new URL('./assets/agents-cursor.avif', import.meta.url).href, png: '599 KB', svg: '129 bytes' },
  { id: '20261004062517404', category: 'Agents', src: new URL('./assets/agents-replit.avif', import.meta.url).href, png: '455 KB', svg: '136 bytes' },
];

const byId = (id: string) => {
  const capture = captures.find(c => c.id === id);
  if (!capture) throw new Error(`Unknown capture ${id}`);
  return capture;
};

export type DownloadedFile = { name: string; kind: 'png' | 'svg'; size: string; capture: Capture };

const pngName = (c: Capture) => `${c.category}_${c.id}_${CATEGORY_ID[c.category]}_1440.png`;
const svgName = (c: Capture) => `url_${c.category}_${c.id}_${CATEGORY_ID[c.category]}_320_1000.svg`;

/** Downloads, newest first, as the recording's Finder lists them: each URL SVG above its PNG. */
export const FILES: DownloadedFile[] = [
  '20261004062222635', '20261004062517404', '20261004062513865', '20261004062509525', '20261004062504313', '20261004062351651',
  '20261004062348610', '20261004062345302', '20261004062336799', '20261004062202878', '20261004062151638', '20261004062146989',
].flatMap(id => {
  const capture = byId(id);
  return [
    { name: svgName(capture), kind: 'svg' as const, size: capture.svg, capture },
    { name: pngName(capture), kind: 'png' as const, size: capture.png, capture },
  ];
});

/**
 * Finder truncates long names in the middle to fit the Name column. It measures
 * glyphs; these counts reproduce what the recording shows for each kind of name.
 */
export function truncateMiddle(name: string) {
  const head = name.startsWith('url_Home') || name.startsWith('Agents') || name.startsWith('Pricing') ? 10 : name.startsWith('Home') ? 9 : 11;
  const tail = name.startsWith('Home') ? 10 : 11;
  return `${name.slice(0, head)}…${name.slice(-tail)}`;
}

export type Placed = { file: DownloadedFile; x: number; y: number; width: number; height: number };

/**
 * Figma's import grid: the dropped files flow five to a row in Finder order, each
 * on the row's bottom edge. Measured from the recording at 3.1% zoom.
 */
export const IMPORTED: Placed[] = (() => {
  const placed: Placed[] = [];
  for (let row = 0; row * IMPORT.perRow < FILES.length; row++) {
    let x = IMPORT.x;
    const y = IMPORT.y + row * IMPORT.rowPitch;
    for (const file of FILES.slice(row * IMPORT.perRow, (row + 1) * IMPORT.perRow)) {
      const size = file.kind === 'png' ? IMPORT.png : IMPORT.svg;
      placed.push({ file, x, y: y + IMPORT.png.height - size.height, width: size.width, height: size.height });
      x += size.width + IMPORT.gap;
    }
  }
  return placed;
})();

export type Section = { category: Category; y: number; shots: { capture: Capture; x: number; y: number }[] };

/**
 * The plugin's output: one section per category, categories in the order they
 * were created, screenshots by capture time.
 */
export const SECTIONS: Section[] = (['Home', 'Pricing', 'Agents'] as const).map((category, i) => {
  const y = BOARD.y + i * BOARD.sectionPitch;
  const shots = captures
    .filter(c => c.category === category)
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((capture, j) => ({ capture, x: BOARD.x + BOARD.pad + j * (BOARD.shot.width + BOARD.gap), y: y + BOARD.labelHeight + BOARD.labelGap + BOARD.pad }));
  return { category, y, shots };
});

export const ALL_CAPTURES = captures;
