import {copyFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {writeFormats} from './formats.mjs';
import {officialSimulator, officialSource} from './official-sim.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const outdir = resolve(process.argv[2] || root + 'dist');
const source = await officialSource(resolve(root, '../android/build/data-cache'));
const simulator = officialSimulator(source, root);
await build({
  absWorkingDir: root,
  plugins: [simulator],
  nodePaths: [resolve(root, 'node_modules')],
  inject: [resolve(root, 'src/worker-globals.ts')],
  entryPoints: {worker: 'src/worker.ts', client: 'src/client.ts'},
  outdir,
  bundle: true,
  splitting: true,
  format: 'esm',
  platform: 'browser',
  define: {global: 'globalThis'},
  target: 'chrome89',
  minify: true,
  legalComments: 'linked',
});

await writeFormats(root, outdir, simulator);

await copyFile(resolve(source, 'LICENSE'), resolve(outdir, 'showdown-LICENSE.txt'));
