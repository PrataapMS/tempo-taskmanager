// Lists every package in package-lock.json with its declared licence. Shared by the licence check and
// the third-party notice.
import { readFileSync } from 'node:fs';

function readManifest(path) {
  try {
    return JSON.parse(readFileSync(`${path}/package.json`, 'utf8'));
  } catch {
    return undefined; // Not installed on this machine, e.g. another platform's binary.
  }
}

function asExpression(license) {
  return typeof license === 'string' ? license : license?.type;
}

// The lockfile drops the deprecated `licenses` array, so fall back to the installed package.json.
function licenseOf(path, entry) {
  if (entry.license) return asExpression(entry.license);
  const pkg = readManifest(path);
  if (pkg?.license) return asExpression(pkg.license);
  if (Array.isArray(pkg?.licenses)) return pkg.licenses.map(asExpression).join(' OR ');
  return undefined;
}

export function lockedPackages() {
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
  return Object.entries(lock.packages)
    .filter(([path, entry]) => path !== '' && !entry.link)
    .map(([path, entry]) => ({
      path,
      name: entry.name ?? path.replace(/^.*node_modules\//, ''),
      version: entry.version,
      license: licenseOf(path, entry),
      production: !entry.dev && !entry.devOptional,
    }));
}
