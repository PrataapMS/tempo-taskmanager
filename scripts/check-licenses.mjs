// Fails if any locked dependency (production or dev) is not under a free-software licence on the
// allow list (F-Droid, spec §13). Reads package-lock.json, so it also covers platform-specific
// packages that are not installed on this machine.
import satisfies from 'spdx-satisfies';
import { lockedPackages } from './lockfile-licenses.mjs';

const allowed = [
  'MIT',
  'MIT-0',
  'ISC',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  '0BSD',
  'BlueOak-1.0.0',
  'MPL-2.0',
  'CC0-1.0',
  'CC-BY-3.0',
  'CC-BY-4.0',
  'OFL-1.1',
  'Python-2.0',
  'Unlicense',
  'LGPL-3.0-or-later',
];

function isAllowed(expression) {
  try {
    return satisfies(expression, allowed);
  } catch {
    return false; // Not a valid SPDX expression, e.g. "UNLICENSED" or "SEE LICENSE IN ...".
  }
}

const packages = lockedPackages();
const failures = packages
  .filter((p) => !p.license || !isAllowed(p.license))
  .map((p) => `${p.name}@${p.version}: ${p.license ?? 'no licence'}`);

if (failures.length > 0) {
  console.error(`Dependencies outside the licence allow list:\n  ${failures.join('\n  ')}`);
  process.exit(1);
}
process.stdout.write(`${packages.length} packages, all licences allowed.\n`);
