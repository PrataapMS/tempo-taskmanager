// Fails if a tracked file contains machine-local details: home-folder paths or SSH key file names.
import { spawnSync } from 'node:child_process';

const pattern = String.raw`/Users/[^/[:space:]]+|/home/[a-z][^/[:space:]]*/|[A-Za-z]:\\Users\\|~/\.ssh|\.ssh/|(^|[^[:alnum:]_])id_(rsa|dsa|ecdsa|ed25519)`;
const result = spawnSync('git', ['grep', '-nIE', pattern, '--', '.', ':!scripts/check-private-info.mjs'], {
  encoding: 'utf8',
});

if (result.status === 0) {
  console.error('Machine-local details found in tracked files:\n' + result.stdout);
  process.exit(1);
}
if (result.status !== 1) {
  console.error(result.stderr);
  process.exit(2);
}
