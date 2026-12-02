import { macCursors, type CursorImage, type CursorSet } from '@portfolio/demo-engine';

const arrow = macCursors.arrow as CursorImage;

// macOS's copy cursor: the arrow with a green plus badge at its lower right,
// shown while files are dragged over an app that will copy them. Built from the
// captured arrow so the two match exactly.
const W = 23;
const H = 28;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<image href="${arrow.src}" width="${arrow.width}" height="${arrow.height}"/>
<circle cx="16.5" cy="21" r="5.6" fill="#2fb24c" stroke="#fff" stroke-width="1"/>
<path d="M16.5 18v6M13.5 21h6" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>
</svg>`;

export const cursors: CursorSet = {
  ...macCursors,
  dragCopy: { src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, width: W, height: H, hotspot: arrow.hotspot },
};
