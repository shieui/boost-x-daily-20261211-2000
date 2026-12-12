// Entry program for the make.fun boost-posts bounty boost-x-daily-20261211-2000
// (Node 22, standard library only).
//
// What it does: it reads POSTS.json from the repository root, checks that it
// really is the list form the house reads -- an object with a "posts" key
// holding an array of post addresses -- and writes that same JSON, byte for
// byte, to /output/POSTS.json. Every address must be a real X status URL
// (https://x.com/<handle>/status/<id>) and no address may repeat: a stray
// non-X link or a duplicated post would otherwise be copied through
// silently and only fail later, at the house's read. After writing, the
// output is read back and compared byte for byte with the input, so a
// truncated or mangled write is caught here too. It exits 0 on success and
// 1 on any problem, so a bad POSTS.json fails loudly instead of being
// silently copied.
//
// Nothing this program writes is scored: the house reads POSTS.json from the
// repository and the posts themselves from X, and counts their reposts,
// quotes and likes there. The entry is the posts: up to 4 of my own on X,
// each quoting or replying directly to a different one of make.fun's newest
// posts on x.com/makefunai, all from @KittGao, each in words of its own with
// make.fun or @makefunai and my play code in its text.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR
// stand in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

mkdirSync(OUTPUT_DIR, { recursive: true });

const postsPath = join(BOT_DIR, 'POSTS.json');
let raw: string;
try {
  raw = readFileSync(postsPath, 'utf8');
} catch (err) {
  fail(`could not read ${postsPath}: ${(err as Error).message}`);
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw);
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${(err as Error).message}`);
}

if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
  fail('POSTS.json must be an object of the form {"posts": [...]}');
}

const posts = (parsed as Record<string, unknown>).posts;
if (!Array.isArray(posts)) {
  fail('POSTS.json must hold a "posts" array');
}
if (posts.length < 1 || posts.length > 4) {
  fail(`POSTS.json must name 1 to 4 posts, got ${posts.length}`);
}
const STATUS_URL = /^https:\/\/x\.com\/[A-Za-z0-9_]{1,15}\/status\/\d+$/;
const seen = new Set<string>();
for (const post of posts) {
  if (typeof post !== 'string' || !STATUS_URL.test(post)) {
    fail(`POSTS.json holds a bad post address: ${String(post)}`);
  }
  if (seen.has(post)) {
    fail(`POSTS.json names the same post twice: ${post}`);
  }
  seen.add(post);
}

const outputPath = join(OUTPUT_DIR, 'POSTS.json');
writeFileSync(outputPath, raw, 'utf8');

// Read the output back and require byte identity with the input: the house
// reads what landed in /output, so a short or corrupted write must fail
// here rather than pass as a clean run.
const written = readFileSync(outputPath);
if (!written.equals(Buffer.from(raw, 'utf8'))) {
  fail(`${outputPath} does not match POSTS.json byte for byte`);
}
