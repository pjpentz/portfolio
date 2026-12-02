// Prints the resume page to the PDF the site's Resume buttons download. Needs
// Google Chrome. Run with Node 22+ while the site is being served.
//
//   pnpm site                                  (or pnpm build && pnpm serve)
//   node tools/resume-pdf.ts [url] [out]
//
// The url defaults to http://127.0.0.1:5190/resume and the PDF to
// apps/site/public/Patrick-Pentz-Resume.pdf (profile.resumeFile). Chrome prints in
// light mode, with the page's print stylesheet: one Letter page, no header or
// footer. The PDF's title is
// "Patrick Pentz Resume", from profile.resumeFile; its author and creator are
// Patrick, not HeadlessChrome.
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { profile } from '../content/src/profile.ts';
import { launchChrome } from './chrome.ts';

const url = process.argv[2] ?? 'http://127.0.0.1:5190/resume';
const out = resolve(process.argv[3] ?? `apps/site/public/${profile.resumeFile}`);
const sleep = (ms: number) => new Promise(done => setTimeout(done, ms));

const chrome = await launchChrome('resume-pdf');
try {
  const { send, evaluate } = chrome;
  await send('Page.enable');
  await send('Emulation.setEmulatedMedia', { media: 'print', features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  const navigation = await send('Page.navigate', { url });
  if (typeof navigation.errorText === 'string') throw new Error(`Couldn't load ${url}: ${navigation.errorText}. Is the site running?`);
  // Wait for the page, its fonts and hydration, then make sure it's the resume
  // and not an error page, so a bad run never replaces the PDF.
  const ready = () => evaluate<boolean>(`document.readyState === 'complete' && !!document.querySelector('main.resume h1') && document.fonts.status === 'loaded'`);
  let loaded = false;
  for (let i = 0; i < 100 && !loaded; i++) {
    loaded = await ready();
    if (!loaded) await sleep(100);
  }
  if (!loaded) throw new Error(`${url} didn't show the resume. Nothing was written.`);
  await sleep(500);
  // The PDF's title is the file's name in words, as viewers and tabs show it.
  // Set last, so nothing on the page can set it back first.
  await evaluate(`document.title = ${JSON.stringify(profile.resumeFile.replace(/\.pdf$/, '').replaceAll('-', ' '))}`);
  const pdf = await send('Page.printToPDF', { preferCSSPageSize: true, printBackground: true });
  writeFileSync(out, credit(Buffer.from(String(pdf.data), 'base64')));
  console.log(`Wrote ${out}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  chrome.close();
}

/**
 * Chrome writes its user agent as the PDF's Creator and no Author. This puts the
 * name in both, padded to the same number of bytes so every offset in the file's
 * cross-reference table still holds.
 */
function credit(pdf: Buffer): Buffer {
  const text = pdf.toString('latin1');
  const creator = /\/Creator \((?:\\.|[^\\)])*\)/.exec(text);
  const name = profile.name.replace(/[\\()]/g, '\\$&');
  const ours = `/Author (${name}) /Creator (${name})`;
  if (!creator || ours.length > creator[0].length) return pdf;
  return Buffer.from(text.replace(creator[0], ours.padEnd(creator[0].length, ' ')), 'latin1');
}
