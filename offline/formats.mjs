import {build} from 'esbuild';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {Teams} from '@pkmn/sim';
import {TeamGenerators} from '@pkmn/randoms';

export async function writeFormats(root, outdir) {
  const result = await build({
    absWorkingDir: root, entryPoints: ['src/rules.ts'], bundle: true,
    platform: 'node', format: 'esm', write: false,
  });
  const source = result.outputFiles[0].text;
  const {formatCatalog} = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  Teams.setGeneratorFactory(TeamGenerators);
  const formats = formatCatalog(id => {
    try { return !!Teams.generate(id, {seed: [1, 2, 3, 4]}).length; } catch { return false; }
  });
  await writeFile(join(outdir, 'formats.json'), JSON.stringify(formats));
}
