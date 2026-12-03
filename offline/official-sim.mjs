import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {mkdir, mkdtemp, rename, rm, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';

export const revision = '0e0041bb5ae5813806ed5514409aaa0a6232b0b4';
const checksum = '0e4e162031d83c4d3bbf88e9f25e11fd10e75a8a7632b37395694c706e4fa5dc';

export async function officialSource(cache) {
  const releases = join(cache, 'showdown');
  const source = join(releases, revision);
  if (existsSync(join(source, 'sim/dex.ts'))) return source;
  await mkdir(releases, {recursive: true});
  const staging = await mkdtemp(join(releases, 'fetch-'));
  try {
    const url = 'https://codeload.github.com/smogon/pokemon-showdown/tar.gz/' + revision;
    const archive = execFileSync('curl', ['--fail', '--silent', '--show-error', '--location', '--retry', '2', url],
      {maxBuffer: 40 * 1024 * 1024});
    if (createHash('sha256').update(archive).digest('hex') !== checksum) throw new Error('Showdown archive hash mismatch');
    await writeFile(join(staging, 'source.gz'), archive);
    await mkdir(join(staging, 'tree'));
    execFileSync('tar', ['-xzf', join(staging, 'source.gz'), '-C', join(staging, 'tree'), '--strip-components=1']);
    try { await rename(join(staging, 'tree'), source); }
    catch (error) { if (!existsSync(join(source, 'sim/dex.ts'))) throw error; }
    return source;
  } finally {
    await rm(staging, {recursive: true, force: true});
  }
}

function rewrite(source, old, replacement) {
  if (!source.includes(old)) throw new Error('Pinned Showdown adapter no longer matches: ' + old);
  return source.replace(old, replacement);
}

export function officialSimulator(source, root) {
  const local = path => join(source, path);
  const catalogPath = local('config/formats.ts');
  const modNames = readdirSync(local('data/mods'), {withFileTypes: true})
    .filter(entry => entry.isDirectory()).map(entry => entry.name);
  const files = readdirSync(local('data'), {recursive: true})
    .filter(name => name.endsWith('.ts') && !name.endsWith('.d.ts') &&
      (!name.startsWith('text/') || name.startsWith('text/en/')))
    .map(name => '/' + name.slice(0, -3));
  const dataModules = files.map(name => '"/data' + name + '":()=>require(' + JSON.stringify(local('data' + name + '.ts')) + ')');
  const library = `
    export * as Streams from ${JSON.stringify(local('lib/streams.ts'))};
    export {Utils} from ${JSON.stringify(local('lib/utils.ts'))};
    export const FS = () => ({readIfExistsSync: () => ''});
  `;
  const template = `
    export {Dex} from ${JSON.stringify(local('sim/dex.ts'))};
    export {Battle, extractChannelMessages} from ${JSON.stringify(local('sim/battle.ts'))};
    export * as BattleStreams from ${JSON.stringify(local('sim/battle-stream.ts'))};
    export {TeamValidator} from ${JSON.stringify(local('sim/team-validator.ts'))};
    export {RandomPlayerAI} from ${JSON.stringify(local('sim/tools/random-player-ai.ts'))};
    import {Teams} from ${JSON.stringify(local('sim/teams.ts'))};
    Teams.setGeneratorFactory = () => {};
    export {Teams};
  `;
  return {
    name: 'official-showdown',
    setup(build) {
      build.onResolve({filter: /^@pkmn\/(sim|randoms)$|^okayu:files$/}, args =>
        ({path: args.path, namespace: 'okayu-sim'}));
      build.onResolve({filter: /^\.\.\/(\.\.\/)*lib$/}, args => {
        if (args.importer.startsWith(source + '/')) return {path: 'lib', namespace: 'okayu-sim'};
      });
      build.onResolve({filter: /^node:(util|crypto)$/}, args => {
        if (args.importer.startsWith(source + '/')) return {path: args.path, namespace: 'okayu-sim'};
      });
      build.onLoad({filter: /.*/, namespace: 'okayu-sim'}, args => {
        const modules = {
          '@pkmn/sim': template,
          '@pkmn/randoms': 'export const TeamGenerators = undefined;',
          'lib': library,
          'node:crypto': 'export const crypto = globalThis.crypto;',
          'node:util': 'export {default as isDeepStrictEqual} from "fast-deep-equal/es6/index.js";',
          'okayu:files': `
            const files={${dataModules.join(',')}};
            export const modNames=${JSON.stringify(modNames)};
            export function loadFile(id){
              if(!files[id])throw Object.assign(new Error('Missing Showdown data '+id),{code:'MODULE_NOT_FOUND'});
              return files[id]();
            }
            loadFile.resolve = id => { if(!files[id])throw Object.assign(new Error(id),{code:'MODULE_NOT_FOUND'}); };
          `,
        };
        return {contents: modules[args.path], loader: 'ts', resolveDir: root};
      });
      build.onLoad({filter: /\/config\/formats\.ts$/}, args => {
        if (args.path !== catalogPath) return;
        // Format callbacks normally get Dex from the Showdown server bootstrap.
        return {contents: "import {Dex} from '../sim/dex';\n" + readFileSync(args.path, 'utf8'), loader:'ts',
          resolveDir: resolve(args.path, '..')};
      });
      build.onLoad({filter: /\/sim\/(dex|dex-text|dex-formats|teams|battle-stream)\.ts$/}, args => {
        if (!args.path.startsWith(source + '/')) return;
        let code = readFileSync(args.path, 'utf8');
        if (args.path.endsWith('/dex.ts')) {
          code = rewrite(code, "import * as fs from 'fs';", "import {loadFile, modNames} from 'okayu:files';");
          code = rewrite(code, "import * as path from 'path';", '');
          code = rewrite(code, "path.resolve(__dirname, '../data')", "'/data'");
          code = rewrite(code, "const MODS_DIR = path.resolve(DATA_DIR, './mods');", "const MODS_DIR = DATA_DIR + '/mods';");
          code = rewrite(code, 'require(filePath)', 'loadFile(filePath)');
          code = rewrite(code, 'fs.readdirSync(MODS_DIR)', 'modNames');
          code = rewrite(code, "require(path.resolve(DATA_DIR, 'aliases'))", "loadFile(DATA_DIR + '/aliases')");
        } else if (args.path.endsWith('/dex-text.ts')) {
          code = rewrite(code, "import * as path from 'path';", "import {loadFile} from 'okayu:files';");
          code = rewrite(code, "path.resolve(__dirname, '../data/text')", "'/data/text'");
          code = rewrite(code, 'require.resolve(filePath)', 'loadFile.resolve(filePath)');
          code = rewrite(code, 'require(filePath)', 'loadFile(filePath)');
        } else if (args.path.endsWith('/dex-formats.ts')) {
          code = rewrite(code, 'require(`${__dirname}/../config/formats`)', 'require(' + JSON.stringify(catalogPath) + ')');
          code = rewrite(code, 'require(`${__dirname}/../config/custom-formats`).Formats', '[]');
        } else if (args.path.endsWith('/battle-stream.ts')) {
          const evalCase = code.indexOf("\t\tcase 'eval':");
          const editCase = code.indexOf("\t\tcase 'editbattle':", evalCase);
          if (evalCase < 0 || editCase < 0) throw new Error('Pinned battle stream no longer matches');
          code = code.slice(0, evalCase) + code.slice(editCase);
        } else {
          code = 'import {loadFile} from "okayu:files";\n' + code.replaceAll(
            /require\(`\.\.\/data\/(.*?)`\)/g, 'loadFile(`/data/$1`)');
        }
        return {contents: code, loader: 'ts', resolveDir: resolve(args.path, '..')};
      });
    },
  };
}
