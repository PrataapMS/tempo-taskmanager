// Writes the third-party licence notice shown in Settings > About: every production dependency with
// its version, licence and licence text. Usage: node scripts/write-license-notice.mjs <out-file>
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { lockedPackages } from './lockfile-licenses.mjs';

const out = process.argv[2];
if (!out) {
  console.error('Usage: node scripts/write-license-notice.mjs <out-file>');
  process.exit(2);
}

function licenseText(path) {
  const file = readdirSync(path).find((name) => /^(licen[cs]e|copying)/i.test(name));
  return file ? readFileSync(`${path}/${file}`, 'utf8').trim() : '(No licence file in the package.)';
}

const entries = lockedPackages()
  // Optional platform binaries for other machines are not installed and not in the build.
  .filter((p) => p.production && existsSync(p.path))
  .map((p) => ({ ...p, text: licenseText(p.path) }))
  .sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version));

const sections = entries.map((p) =>
  [`${p.name}@${p.version}`, `Licence: ${p.license ?? 'not stated'}`, '', p.text].join('\n'),
);
writeFileSync(out, `Third-party software in Tempo\n\n${sections.join(`\n\n${'-'.repeat(72)}\n\n`)}\n`);
process.stdout.write(`Wrote ${entries.length} licence notices to ${out}.\n`);
