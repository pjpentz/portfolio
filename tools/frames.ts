// Frame sheets for reviewing a reference recording. Needs ffmpeg on PATH. Run with Node 22+.
//
//   node tools/frames.ts <video> <outDir> [reference.json]
//
// Writes:
//   sheet-NN.png   every frame at the video's own frame rate, 6 x 4 per sheet, timestamped
//   click-NN.png   when reference.json is given: 0.4s either side of each click, frame by frame
// Contact sheets show order and timing that single screenshots hide.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [videoArg, outArg, referenceArg] = process.argv.slice(2);
if (!videoArg || !outArg) {
  console.error('Usage: node tools/frames.ts <video> <outDir> [reference.json]');
  process.exit(1);
}
const video = resolve(videoArg);
const out = resolve(outArg);
mkdirSync(out, { recursive: true });

const probe = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate,duration', '-of', 'json', video], { encoding: 'utf8' });
const stream = JSON.parse(probe).streams[0] as { r_frame_rate: string; duration: string };
const [num = 30, den = 1] = stream.r_frame_rate.split('/').map(Number);
const fps = num / den;
const duration = Number(stream.duration);
const perSheet = 24;
const sheetSeconds = perSheet / fps;
const stamp = "drawtext=text='%{pts\\:flt}':x=8:y=8:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=4";

const ffmpeg = (args: string[]) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args]);

let sheets = 0;
for (let start = 0; start < duration; start += sheetSeconds) {
  sheets++;
  ffmpeg(['-ss', start.toFixed(3), '-t', sheetSeconds.toFixed(3), '-i', video, '-vf', `setpts=PTS+${start.toFixed(3)}/TB,fps=${fps},scale=480:-1,${stamp},tile=6x4`, '-frames:v', '1', join(out, `sheet-${String(sheets).padStart(2, '0')}.png`)]);
}

let clicks = 0;
if (referenceArg) {
  const reference = JSON.parse(readFileSync(resolve(referenceArg), 'utf8')) as { clicks: { t: number }[] };
  for (const click of reference.clicks) {
    clicks++;
    const start = Math.max(0, click.t - 0.4);
    ffmpeg(['-ss', start.toFixed(3), '-t', '0.8', '-i', video, '-vf', `setpts=PTS+${start.toFixed(3)}/TB,fps=${fps},scale=640:-1,${stamp},tile=4x4`, '-frames:v', '1', join(out, `click-${String(clicks).padStart(2, '0')}.png`)]);
  }
}
console.log(`${out}: ${sheets} sheets at ${fps} fps${clicks ? `, ${clicks} click strips` : ''}`);
