// Nine seconds before the deadline — entry program (Node 22, standard library only).
//
// The entry is the post itself: a short video about the final seconds before a
// contest closes, posted natively on X from a public account. This program does
// the one job the grader needs from the repository: it reads POST.json from the
// repository root, checks that its url is really an X post address, and copies
// it to the output directory, where the house reads it and writes its own
// counts of the post beside it.
//
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
//
// POST.json holds {"url": "https://x.com/<handle>/status/<id>"} once the video
// has been posted; before that it holds the starter placeholder, which this
// program refuses, so a commit that was never posted cannot pass the gate.

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// An X post address as X shows it: https://x.com/<handle>/status/<id> or the
// same on twitter.com (www. or mobile. in front, or /i/web/status/<id>), the
// id digits only; a query or fragment after it is read past.
const POST_URL =
  /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/(?:i\/web\/status\/|[A-Za-z0-9_]{1,15}\/status\/)([0-9]+)(?:[?#].*)?$/;

const postPath = join(BOT_DIR, 'POST.json');

let raw: string;
try {
  raw = readFileSync(postPath, 'utf8');
} catch (err) {
  console.error(`POST.json could not be read from ${BOT_DIR}: ${(err as Error).message}`);
  process.exit(1);
}

// The scorer only reads POST.json up to 16384 bytes; refuse anything larger
// here so a bad file fails loudly instead of silently scoring 0.
if (Buffer.byteLength(raw, 'utf8') > 16384) {
  console.error(`POST.json is ${Buffer.byteLength(raw, 'utf8')} bytes, over the 16384-byte cap.`);
  process.exit(1);
}

let post: unknown;
try {
  post = JSON.parse(raw);
} catch (err) {
  console.error(`POST.json is not valid JSON: ${(err as Error).message}`);
  process.exit(1);
}

if (typeof post !== 'object' || post === null || Array.isArray(post)) {
  console.error('POST.json must be a JSON object with a url field.');
  process.exit(1);
}

const url = (post as { url?: unknown }).url;
if (typeof url !== 'string' || !POST_URL.test(url)) {
  // Show what was found, trimmed, so a placeholder or a typo is obvious.
  const shown = typeof url === 'string' ? url.slice(0, 120) : String(url);
  console.error(
    `POST.json url is not an X post address (https://x.com/<handle>/status/<id>): ${shown}. ` +
      'Post the video first, then put its address in POST.json.',
  );
  process.exit(1);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  copyFileSync(postPath, join(OUTPUT_DIR, 'POST.json'));
} catch (err) {
  console.error(`POST.json could not be copied to ${OUTPUT_DIR}: ${(err as Error).message}`);
  process.exit(1);
}

console.log(`POST.json copied to ${join(OUTPUT_DIR, 'POST.json')}: ${url}`);
