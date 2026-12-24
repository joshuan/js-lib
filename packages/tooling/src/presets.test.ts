import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { ESLint, type Linter } from 'eslint';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

type Options = Readonly<Record<string, unknown>>;
type VitestConfig = {
  readonly test: { readonly projects: ReadonlyArray<{ readonly test: Options }> };
};

const { createApplicationEslintConfig } = (await import(
  new URL('./eslint.mjs', import.meta.url).href
)) as { createApplicationEslintConfig: (options: Options) => Linter.Config[] };
const { createNestNextVitestConfig, createNextVitestConfig } = (await import(
  new URL('./vitest.mjs', import.meta.url).href
)) as Record<
  'createNestNextVitestConfig' | 'createNextVitestConfig',
  (options: Options) => VitestConfig
>;

let root = '';

beforeEach(async () => {
  root = await realpath(await mkdtemp(join(tmpdir(), 'joshuan-tooling-')));
});

afterEach(() => rm(root, { recursive: true, force: true }));

async function write(path: string, text: string): Promise<void> {
  await mkdir(dirname(join(root, path)), { recursive: true });
  await writeFile(join(root, path), text);
}

describe('createApplicationEslintConfig', () => {
  /** Lints one web module with the given import and returns the rules it breaks. */
  async function brokenRules(specifier: string, options: Options): Promise<Array<string | null>> {
    await write('src/web/shared/module.ts', `export * from '${specifier}';\n`);
    await write(
      'tsconfig.json',
      JSON.stringify({
        compilerOptions: { module: 'ESNext', moduleResolution: 'Bundler', strict: true },
        include: ['src'],
      }),
    );
    const eslint = new ESLint({
      cwd: root,
      overrideConfigFile: true,
      overrideConfig: createApplicationEslintConfig({
        rootDirectory: root,
        projects: ['./tsconfig.json'],
        fsd: false,
        ...options,
      }),
    });
    const [result] = await eslint.lintFiles(['src/web/shared/module.ts']);
    return result?.messages.map((message) => message.ruleId) ?? [];
  }

  it.each(['../../server/domain/user', '../../server/app.module.js', '@/server/x', 'src/server/x'])(
    'keeps %s out of browser code when asked to',
    async (specifier) => {
      expect(await brokenRules(specifier, { forbidServerImports: true })).toEqual([
        '@typescript-eslint/no-restricted-imports',
      ]);
    },
  );

  it.each(['next/server', './server/portal-data', '../../shared/contracts/user'])(
    'lets browser code import %s',
    async (specifier) => {
      expect(await brokenRules(specifier, { forbidServerImports: true })).toEqual([]);
    },
  );

  it('does not check server imports by default', async () => {
    expect(await brokenRules('../../server/domain/user', {})).toEqual([]);
  });
});

describe('Vitest presets', () => {
  const environments = (config: VitestConfig) =>
    config.test.projects.map((project) => project.test.environment);

  it('run web tests in jsdom unless the application names another environment', async () => {
    await write('.swcrc', '{}');
    for (const create of [createNestNextVitestConfig, createNextVitestConfig]) {
      expect(environments(create({ rootDirectory: root }))).toEqual(['node', 'jsdom']);
      expect(environments(create({ rootDirectory: root, webEnvironment: 'node' }))).toEqual([
        'node',
        'node',
      ]);
    }
  });
});
