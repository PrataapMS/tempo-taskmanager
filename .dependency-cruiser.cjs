/**
 * Spec §3, "The dependency rule". Imports only point inward. A forbidden import fails CI.
 *
 *   app ──wires──▶ features, infrastructure
 *   features ──calls──▶ application (use-cases)        never infrastructure
 *   infrastructure ──implements──▶ application (ports)
 *   application ──▶ domain
 *   domain ──▶ nothing in the app
 *
 * `shared/` (ids, result type, flags, messages) and `ui/` (design system) are leaf utilities.
 */
const FRAMEWORKS = '^(preact|@preact|wouter|wouter-preact|dexie|@capacitor)(/|$)';

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      from: { path: '^src' },
      to: { circular: true },
    },
    {
      name: 'domain-imports-nothing-from-the-app',
      comment: 'domain/ is plain TypeScript: it may use only shared/ and pure libraries.',
      severity: 'error',
      from: { path: '^src/domain' },
      to: { path: '^src/(app|application|infrastructure|features|ui)/' },
    },
    {
      name: 'domain-uses-no-framework',
      comment: 'domain/ has zero framework imports (spec §3 folder structure).',
      severity: 'error',
      from: { path: '^src/(domain|application)' },
      to: { dependencyTypes: ['npm'], path: FRAMEWORKS },
    },
    {
      name: 'application-imports-only-domain',
      severity: 'error',
      from: { path: '^src/application' },
      to: { path: '^src/(app|infrastructure|features|ui)/' },
    },
    {
      name: 'features-never-import-infrastructure',
      comment: 'Features call use-cases; only the composition root wires adapters.',
      severity: 'error',
      from: { path: '^src/features' },
      to: { path: '^src/(app|infrastructure)/' },
    },
    {
      name: 'features-do-not-reach-into-each-other',
      comment: "Modular by contract: features never import each other's internals.",
      severity: 'error',
      from: { path: '^src/features/([^/]+)/' },
      to: { path: '^src/features/([^/]+)/', pathNot: '^src/features/$1/' },
    },
    {
      name: 'infrastructure-does-not-import-ui-or-features',
      severity: 'error',
      from: { path: '^src/infrastructure' },
      to: { path: '^src/(app|features|ui)/' },
    },
    {
      name: 'ui-is-a-leaf',
      comment: 'The design system knows nothing about tasks, storage or screens.',
      severity: 'error',
      from: { path: '^src/ui' },
      to: { path: '^src/(app|application|infrastructure|features|domain)/' },
    },
    {
      name: 'shared-is-a-leaf',
      severity: 'error',
      from: { path: '^src/shared' },
      to: { path: '^src/(app|application|infrastructure|features|ui|domain)/' },
    },
    {
      name: 'not-to-unresolvable',
      severity: 'error',
      from: {},
      to: { couldNotResolve: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '\\.(test|spec)\\.tsx?$' },
    tsConfig: { fileName: 'tsconfig.json' },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      extensions: ['.ts', '.tsx', '.js', '.mjs', '.json'],
    },
  },
};
