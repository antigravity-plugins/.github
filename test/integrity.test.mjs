import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ASSETS_DIR = path.join(ROOT, 'assets');

const EXPECTED_SVGS = new Map([
  ['org-hero-dark.svg', '0 0 1200 380'],
  ['org-hero-light.svg', '0 0 1200 380'],
  ['cta-star-dark.svg', '0 0 380 56'],
  ['cta-star-light.svg', '0 0 380 56'],
  ['cta-web-dark.svg', '0 0 380 56'],
  ['cta-web-light.svg', '0 0 380 56'],
  ['skills-plugins-map-dark.svg', '0 0 1200 300'],
  ['skills-plugins-map-light.svg', '0 0 1200 300'],
  ['card-memory-dark.svg', '0 0 580 230'],
  ['card-memory-light.svg', '0 0 580 230'],
  ['card-monitor-dark.svg', '0 0 580 230'],
  ['card-monitor-light.svg', '0 0 580 230'],
  ['card-cua-dark.svg', '0 0 580 230'],
  ['card-cua-light.svg', '0 0 580 230'],
  ['card-github-dark.svg', '0 0 580 230'],
  ['card-github-light.svg', '0 0 580 230'],
  ['org-brand.svg', '0 0 512 512'],
]);

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else {
      out.push(full);
    }
  }
  return out;
}

function validateXmlSvg(raw, fileName) {
  const stripped = raw
    .replace(/^\uFEFF?<\?xml[^>]*\?>\s*/i, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .trim();

  assert.match(stripped, /^<svg\b/, `${fileName}: must start with <svg`);
  assert.match(stripped, /<\/svg>$/, `${fileName}: must end with </svg>`);

  // Ensure no unescaped '&' outside valid XML entities
  const textWithoutEntities = stripped.replace(/&(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);/g, '');
  assert.equal(textWithoutEntities.includes('&'), false, `${fileName}: contains unescaped '&'`);

  // Verify balanced tag structure
  const tagRegex = /<\/?([A-Za-z_][\w:.-]*)(?:\s+[^<>]*?)?\s*\/?>/g;
  const stack = [];
  let match;
  while ((match = tagRegex.exec(stripped)) !== null) {
    const token = match[0];
    const name = match[1];
    if (token.startsWith('</')) {
      const top = stack.pop();
      assert.equal(top, name, `${fileName}: mismatched closing tag </${name}> (expected </${top}>)`);
    } else if (!token.endsWith('/>')) {
      stack.push(name);
    }
  }
  assert.deepEqual(stack, [], `${fileName}: unclosed XML tags remain: ${stack.join(', ')}`);
}

test('privacy, zero-email, zero-secret, and banned-string gate across all tracked files', () => {
  const atSymbol = String.fromCharCode(64);
  const bannedSubstrings = [
    ['c', 'w', 'h'].join(''),
    ['q', 'q', '.', 'c', 'o', 'm'].join(''),
    ['1', '6', '3', '.', 'c', 'o', 'm'].join(''),
    ['d', 'o', 'u', 'n', 'm', 'e', 'n', 't'].join(''),
    ['c', 'o', 'm', 'p', 'i', 'l', 'e', 'a', 'p', 'p'].join(''),
    ['a', 'g', 'y', '-', 'f', 'a', 's', 't'].join(''),
    ['n', 'o', 'd', 'i', 'f', 'f', 'e', 'r', 'e', 'n', 't', 'i', 'a', 'b', 'l', 'e', '/'].join(''),
    ['c', ':', '\\', 'u', 's', 'e', 'r', 's'].join(''),
    ['f', ':', '\\'].join(''),
    ['e', ':', '\\'].join(''),
  ];

  const secretPatterns = [
    new RegExp(['g', 'h', 'p', '_'].join('') + '[A-Za-z0-9]{20,}'),
    new RegExp(['g', 'h', 'o', '_'].join('') + '[A-Za-z0-9]{20,}'),
    new RegExp(['g', 'i', 't', 'h', 'u', 'b', '_', 'p', 'a', 't', '_'].join('') + '[A-Za-z0-9_]{20,}'),
    new RegExp(['s', 'k', '-'].join('') + '[A-Za-z0-9]{20,}'),
    new RegExp(['A', 'I', 'z', 'a'].join('') + '[0-9A-Za-z_-]{20,}'),
    new RegExp(['-----BEGIN ', 'PRIVATE KEY-----'].join('')),
  ];

  const textExt = new Set(['.md', '.svg', '.mjs', '.js', '.json', '.txt', '.yml', '.yaml']);
  const files = walkFiles(ROOT);
  assert.ok(files.length >= 20, 'Expected full asset + doc + test file tree');

  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    if (!textExt.has(ext)) continue;
    const rel = path.relative(ROOT, file);
    const content = fs.readFileSync(file, 'utf8');
    const lower = content.toLowerCase();

    assert.equal(content.includes(atSymbol), false, `${rel}: must not contain '${atSymbol}'`);

    for (const banned of bannedSubstrings) {
      assert.equal(lower.includes(banned), false, `${rel}: contains banned substring '${banned}'`);
    }

    for (const pattern of secretPatterns) {
      assert.equal(pattern.test(content), false, `${rel}: matched secret token pattern ${pattern}`);
    }
  }
});

test('all expected SVG assets exist, parse as valid XML, and declare exact viewBox dimensions', () => {
  const actualSvgs = fs.readdirSync(ASSETS_DIR).filter((f) => f.endsWith('.svg')).sort();
  assert.deepEqual(actualSvgs, [...EXPECTED_SVGS.keys()].sort());

  for (const [fileName, expectedViewBox] of EXPECTED_SVGS.entries()) {
    const svgPath = path.join(ASSETS_DIR, fileName);
    const content = fs.readFileSync(svgPath, 'utf8');
    validateXmlSvg(content, fileName);
    assert.ok(
      content.includes(`viewBox="${expectedViewBox}"`),
      `${fileName}: expected viewBox="${expectedViewBox}"`,
    );
  }
});

test('org-avatar-512.png exists with valid PNG header and exact 512x512 IHDR dimensions', () => {
  const pngPath = path.join(ASSETS_DIR, 'org-avatar-512.png');
  assert.equal(fs.existsSync(pngPath), true, 'assets/org-avatar-512.png must exist');
  const buf = fs.readFileSync(pngPath);
  assert.ok(buf.length > 5000, 'PNG file size must be non-trivial');
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'Invalid PNG signature');
  assert.equal(buf.subarray(12, 16).toString('ascii'), 'IHDR', 'Missing IHDR chunk');
  assert.equal(buf.readUInt32BE(16), 512, 'PNG width must be 512');
  assert.equal(buf.readUInt32BE(20), 512, 'PNG height must be 512');
});

test('all raw.githubusercontent.com asset references in Markdown docs resolve to files in assets/', () => {
  const docFiles = ['README.md', 'profile/README.md', 'profile/README.zh-CN.md'];
  const prefix = 'https://raw.githubusercontent.com/antigravity-plugins/.github/main/assets/';
  const refRegex = /https:\/\/raw\.githubusercontent\.com\/antigravity-plugins\/\.github\/main\/assets\/([A-Za-z0-9._-]+)/g;

  for (const relDoc of docFiles) {
    const fullDoc = path.join(ROOT, relDoc);
    assert.equal(fs.existsSync(fullDoc), true, `Missing ${relDoc}`);
    const content = fs.readFileSync(fullDoc, 'utf8');
    const matches = [...content.matchAll(refRegex)];

    if (relDoc.startsWith('profile/')) {
      assert.ok(matches.length >= 16, `${relDoc}: expected adaptive dark/light SVG references (found ${matches.length})`);
      // Ensure every dark/light SVG image (excluding org-brand.svg) is referenced
      const referencedSet = new Set(matches.map((m) => m[1]));
      for (const svgName of EXPECTED_SVGS.keys()) {
        if (svgName === 'org-brand.svg') continue;
        assert.equal(
          referencedSet.has(svgName),
          true,
          `${relDoc}: missing reference to ${prefix}${svgName}`,
        );
      }
    }

    for (const match of matches) {
      const assetFile = match[1];
      const assetPath = path.join(ASSETS_DIR, assetFile);
      assert.equal(fs.existsSync(assetPath), true, `${relDoc}: referenced asset assets/${assetFile} does not exist`);
    }
  }
});
