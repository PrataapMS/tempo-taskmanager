// @vitest-environment node
import { fileURLToPath, URL } from 'node:url';
import { build, type Plugin, type Rollup } from 'vite';
import { afterEach, expect, test, vi } from 'vitest';
import * as flags from '@/shared/flags';

// Builds an entry that hides a marker behind every flag, in both import styles, and checks that
// production output keeps exactly the markers of enabled flags (#63).
const names = Object.keys(flags).filter((name) => name !== 'CURRENT_ITERATION');
const enabledInProduction = (name: string): boolean =>
  name === 'galleryEnabled' ? false : flags[name as keyof typeof flags] === true;

const entryId = '\0gated-entry';
const entry = [
  "import * as flags from '@/shared/flags';",
  `import { ${names.join(', ')} } from '@/shared/flags';`,
  "console.log('marker:always');",
  ...names.flatMap((name) => [
    `if (flags.${name}) console.log('marker:flags.${name}');`,
    `if (${name}) console.log('marker:${name}');`,
  ]),
].join('\n');

const gatedEntry: Plugin = {
  name: 'gated-entry',
  resolveId: (id) => (id === entryId ? id : null),
  load: (id) => (id === entryId ? entry : null),
};

afterEach(() => vi.unstubAllEnvs());

test('production build leaves out code behind a disabled flag', async () => {
  vi.stubEnv('NODE_ENV', 'production'); // as in `vite build`; Vitest sets it to "test"
  const output = (await build({
    configFile: false,
    logLevel: 'silent',
    resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } },
    plugins: [gatedEntry],
    build: { write: false, rollupOptions: { input: entryId } },
  })) as Rollup.RollupOutput;
  const code = output.output.map((file) => (file.type === 'chunk' ? file.code : '')).join('\n');

  expect(code).toContain('marker:always');
  expect(names).toContain('calendar');
  for (const name of names) {
    expect(typeof flags[name as keyof typeof flags], name).toBe('boolean');
    for (const marker of [`marker:flags.${name}`, `marker:${name}`]) {
      if (enabledInProduction(name)) expect(code).toContain(marker);
      else expect(code).not.toContain(marker);
    }
  }
});
