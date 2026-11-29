import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {writeFormats} from './formats.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const outdir = resolve(process.argv[2] || root + 'dist');
await build({
  absWorkingDir: root,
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

await writeFormats(root, outdir);
