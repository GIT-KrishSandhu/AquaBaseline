import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const FRONTEND_SRC = path.join(ROOT, 'frontend', 'src');

// First-view pages and chrome that must stay in plain English (outside <details> / technical toggles)
const PLAIN_FILES = [
  'pages/Today.tsx',
  'pages/Buildings.tsx',
  'pages/Problems.tsx',
  'pages/Savings.tsx',
  'pages/Practice.tsx',
  'pages/CheckData.tsx',
  'components/Navbar.tsx',
  'components/Footer.tsx',
  'components/PlainStatusBadge.tsx',
  'components/DataSourceBanner.tsx',
];

const BANNED_TERMS = [
  /\banomaly\b/i,
  /\banomaly score\b/i,
  /\bisolation forest\b/i,
  /\bIQR\b/,
  /\bESG\b/,
  /\bSLA\b/,
  /L\/person\/day/i,
  /\bScenario Lab\b/i,
];

// Strip JSX string literals inside className="..." or <details>...</details>
function stripDetailsAndClassNames(source) {
  let out = source.replace(/<details[\s\S]*?<\/details>/g, '');
  out = out.replace(/className="[^"]*"/g, '');
  out = out.replace(/className=\{[^}]*\}/g, '');
  // Remove import lines and TypeScript type/interface/variable identifiers where possible by checking string/JSX text,
  // or simply strip import lines:
  out = out
    .split('\n')
    .filter((line) => !line.trim().startsWith('import '))
    .join('\n');
  return out;
}

const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

let failures = [];

for (const rel of PLAIN_FILES) {
  const full = path.join(FRONTEND_SRC, rel);
  if (!fs.existsSync(full)) {
    failures.push(`Missing file: ${rel}`);
    continue;
  }
  const raw = fs.readFileSync(full, 'utf8');
  const text = stripDetailsAndClassNames(raw);
  for (const re of BANNED_TERMS) {
    const m = text.match(re);
    if (m) {
      failures.push(`${rel}: contains banned first-view jargon "${m[0]}"`);
    }
  }
  if (EMOJI_RE.test(raw)) {
    failures.push(`${rel}: contains emoji character`);
  }
}

if (failures.length > 0) {
  console.error('Plain-language & UI check failed:');
  for (const f of failures) console.error(' - ' + f);
  process.exit(1);
} else {
  console.log(`Plain-language & UI check passed (${PLAIN_FILES.length} files checked).`);
}
