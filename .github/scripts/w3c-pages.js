'use strict';

// Preloaded into the engine's act-report.js, answers fetches of W3C's ACT test
// cases and their assets from a checkout of w3c/wcag-act-rules. Any other URL,
// and a file the checkout does not have, is fetched as usual.
//
//   node -r ./.github/scripts/w3c-pages.js core/scripts/act-report.js
//
// W3C_PAGES_DIR names the checkout; ./wcag-act-rules by default.

const fs = require('node:fs');
const path = require('node:path');

const ORIGIN = 'https://www.w3.org';
const SITE_PATH = '/WAI/content-assets/';
const ROOT = path.resolve(process.env.W3C_PAGES_DIR || 'wcag-act-rules', 'content-assets');

// The content types w3.org serves.
const CONTENT_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp3': 'audio/mp3',
  '.mp4': 'video/mp4',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.vtt': 'text/vtt; charset=utf-8',
  '.webm': 'video/webm',
  '.xhtml': 'application/xhtml+xml',
  '.xml': 'application/xml'
};

// Without the list of test cases the whole corpus would come from w3.org.
if (!fs.existsSync(path.join(ROOT, 'wcag-act-rules', 'testcases.json'))) {
  throw new Error(`No wcag-act-rules/testcases.json in ${ROOT}: is w3c/wcag-act-rules checked out?`);
}

function fileFor(url) {
  const { origin, pathname } = new URL(url);
  if (origin !== ORIGIN || !pathname.startsWith(SITE_PATH)) return null;
  const file = path.join(ROOT, decodeURIComponent(pathname.slice(SITE_PATH.length)));
  if (!file.startsWith(ROOT + path.sep)) return null;
  return fs.statSync(file, { throwIfNoEntry: false })?.isFile() ? file : null;
}

const fetchFromNetwork = globalThis.fetch;
let served = 0;
let fetched = 0;

globalThis.fetch = async (input, init) => {
  const file = fileFor(input instanceof Request ? input.url : String(input));
  if (!file) {
    fetched += 1;
    return fetchFromNetwork(input, init);
  }
  served += 1;
  const type = CONTENT_TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
  return new Response(fs.readFileSync(file), { headers: { 'content-type': type } });
};

process.on('exit', () => {
  console.log(`${served} requests answered from w3c/wcag-act-rules, ${fetched} sent to the network.`);
});
