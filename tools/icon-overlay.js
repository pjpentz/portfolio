// Overlays traced icons on the recording, to check a trace before it ships. Runs in
// the studio's browser console, which Vite serves files to through /@fs:
//
//   const repo = '/@fs/<absolute repo path>';
//   const { compare } = await import(`${repo}/tools/icon-overlay.js`);
//   const { ICONS } = await import(`${repo}/scenes/<id>/src/iconPaths.ts?${Date.now()}`);
//   await compare({
//     icons: ICONS,                                   // { name: { box, svg } }
//     frames: { toolbar: `${repo}/.cache/<id>/f-8.9.png` },   // full-resolution frames
//     specs: { frame: ['toolbar', 416.5, 928], move: ['toolbar', 360, 928, true] },
//   });
//
// specs give each icon's frame, its box center in UI pixels, and true for light ink on
// a dark ground. Each row shows the recording, the trace and an overlay (recording
// gray, trace pink), with an overlap score: 1 is identical, and video compression
// keeps a perfect trace near 0.95. The function returns the scores.

const images = new Map();
const load = src => {
  if (!images.has(src)) images.set(src, new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }));
  return images.get(src);
};

/** Ink 0..1 against the top-left pixel, normalized to the darkest stroke. */
function inkOf(data, light) {
  const n = data.length / 4;
  const lum = Array.from({ length: n }, (_, i) => 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]);
  const diff = lum.map(l => Math.max(0, light ? l - lum[0] : lum[0] - l));
  const max = [...diff].sort((a, b) => a - b)[Math.floor(n * 0.995)] || 1;
  return diff.map(d => Math.min(1, d / max));
}

export async function compare({ icons, frames, specs, recordingScale = 2, zoom = 3 }) {
  const host = document.getElementById('icon-overlay') ?? document.body.appendChild(Object.assign(document.createElement('div'), { id: 'icon-overlay' }));
  host.style.cssText = 'position:fixed;inset:0;z-index:99999;overflow:auto;display:flex;flex-wrap:wrap;align-content:flex-start;gap:4px 16px;padding:8px;background:#fff;color:#000;font:11px/1.3 monospace';
  host.innerHTML = '';
  const scores = [];
  for (const [name, [frameKey, cx, cy, light]] of Object.entries(specs)) {
    const { box, svg } = icons[name];
    const s = box * recordingScale;
    const recorded = document.createElement('canvas');
    recorded.width = recorded.height = s;
    recorded.getContext('2d').drawImage(await load(frames[frameKey]), cx * recordingScale - s / 2, cy * recordingScale - s / 2, s, s, 0, 0, s, s);
    const inkA = inkOf(recorded.getContext('2d').getImageData(0, 0, s, s).data, light);
    const doc = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box} ${box}" width="${s}" height="${s}" fill="none" stroke="#000" stroke-width="1" color="#000">${svg}</svg>`;
    const traced = document.createElement('canvas');
    traced.width = traced.height = s;
    const tx = traced.getContext('2d');
    tx.fillStyle = '#fff';
    tx.fillRect(0, 0, s, s);
    tx.drawImage(await load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(doc)}#${Math.random()}`), 0, 0, s, s);
    const inkB = inkOf(tx.getImageData(0, 0, s, s).data, false);
    let both = 0, either = 0;
    inkA.forEach((a, i) => { both += Math.min(a, inkB[i]); either += Math.max(a, inkB[i]); });
    const score = +(both / either).toFixed(3);
    scores.push({ name, score });

    const cell = s * zoom;
    const row = document.createElement('canvas');
    row.width = cell * 3 + 8;
    row.height = cell;
    const rx = row.getContext('2d');
    rx.fillStyle = '#fff';
    rx.fillRect(0, 0, row.width, row.height);
    const paint = (ink, dx, color) => ink.forEach((v, i) => {
      if (v < 0.02) return;
      rx.fillStyle = color(v);
      rx.fillRect(dx + (i % s) * zoom, Math.floor(i / s) * zoom, zoom, zoom);
    });
    paint(inkA, 0, v => `rgba(0,0,0,${v})`);
    paint(inkB, cell + 4, v => `rgba(0,0,0,${v})`);
    paint(inkA, cell * 2 + 8, v => `rgba(0,0,0,${v * 0.45})`);
    paint(inkB, cell * 2 + 8, v => `rgba(230,0,160,${v * 0.6})`);
    const item = document.createElement('div');
    item.style.cssText = 'display:flex;gap:8px;align-items:flex-start';
    item.append(row, Object.assign(document.createElement('div'), { textContent: `${name}\n${score}`, style: 'white-space:pre' }));
    host.append(item);
  }
  return scores;
}
