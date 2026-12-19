// @vitest-environment node
// Spec §9 guard rail: every mode x accent pair must reach 4.5:1 for text and 3:1 for icons.
// --color-border is a decorative divider, not a control boundary, so it is not checked.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { hex as contrast } from 'wcag-contrast';
import { describe, expect, it } from 'vitest';

const read = (f: string) => readFileSync(join(process.cwd(), 'src/ui/tokens', f), 'utf8');

const primitives = Object.fromEntries(
  [...read('primitives.css').matchAll(/--(p-[\w-]+):\s*(#[0-9a-f]{3,6})/gi)].map((m) => [m[1], m[2]]),
);
const semantic = read('semantic.css');

type Side = 'light' | 'dark';

function token(css: string, name: string, side: Side): string {
  const m = css.match(
    new RegExp(`--${name}:\\s*light-dark\\(var\\(--([\\w-]+)\\),\\s*var\\(--([\\w-]+)\\)\\)`),
  );
  if (!m) throw new Error(`token --${name} not found`);
  const value = primitives[side === 'light' ? m[1]! : m[2]!];
  if (!value) throw new Error(`primitive for --${name} not found`);
  return value;
}

const accentBlock = (accent: string) =>
  semantic.match(new RegExp(`data-accent='${accent}'\\] \\{([^}]*)\\}`))![1]!;
const accents = [...semantic.matchAll(/data-accent='(\w+)'/g)].map((m) => m[1]!);

const modes: { name: string; side: Side; bg?: string }[] = [
  { name: 'dark', side: 'dark' },
  { name: 'light', side: 'light' },
  { name: 'amoled', side: 'dark', bg: '#000' },
];

describe.each(modes)('$name mode', ({ side, bg: bgOverride }) => {
  const backgrounds = {
    bg: bgOverride ?? token(semantic, 'color-bg', side),
    surface: token(semantic, 'color-surface', side),
    raised: token(semantic, 'color-surface-raised', side),
  };
  const text = ['color-text', 'color-text-muted', 'color-success', 'color-warning', 'color-danger'];

  it.each(Object.entries(backgrounds))('text tokens pass 4.5:1 on %s', (_, background) => {
    for (const name of text) {
      expect(contrast(token(semantic, name, side), background), name).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(accents)('accent %s passes as text, as an icon and under on-accent text', (accent) => {
    const color = token(accentBlock(accent), 'color-accent', side);
    const onAccent = token(semantic, 'color-on-accent', side);
    expect(contrast(color, backgrounds.bg), 'accent on bg').toBeGreaterThanOrEqual(4.5);
    expect(contrast(color, backgrounds.surface), 'accent on surface').toBeGreaterThanOrEqual(4.5);
    expect(contrast(color, backgrounds.raised), 'accent icon on raised').toBeGreaterThanOrEqual(3);
    expect(contrast(onAccent, color), 'text on accent').toBeGreaterThanOrEqual(4.5);
  });

  it.each(accents)('project colour %s passes 3:1 as an icon on every surface', (color) => {
    for (const background of Object.values(backgrounds)) {
      expect(contrast(token(semantic, `color-project-${color}`, side), background)).toBeGreaterThanOrEqual(3);
    }
  });

  it('priority P3 blue passes 3:1 as an icon on every surface', () => {
    for (const background of Object.values(backgrounds)) {
      expect(contrast(token(semantic, 'color-priority-3', side), background)).toBeGreaterThanOrEqual(3);
    }
  });
});

it('covers all 8 accents from the spec', () => {
  expect(accents).toHaveLength(8);
  expect(new Set(accents)).toEqual(
    new Set(['violet', 'coral', 'mint', 'sky', 'pink', 'lime', 'amber', 'red']),
  );
});
