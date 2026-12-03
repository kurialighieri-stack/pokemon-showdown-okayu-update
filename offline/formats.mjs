import {build} from 'esbuild';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';

export async function writeFormats(root, outdir, simulator) {
  const result = await build({
    absWorkingDir: root, plugins: [simulator], nodePaths: [join(root, 'node_modules')], entryPoints: ['src/rules.ts'], bundle: true,
    platform: 'node', format: 'esm', write: false,
  });
  const temporary = await mkdtemp(join(tmpdir(), 'okayu-rules-'));
  let formats, validation;
  try {
    const module = join(temporary, 'catalog.mjs');
    await writeFile(module, result.outputFiles[0].contents);
    const {formatCatalog, validationCatalog, supportsGeneratedTeam} = await import(pathToFileURL(module).href);
    formats = formatCatalog(supportsGeneratedTeam);
    validation = new Map(validationCatalog().map(format => [format.id, format]));
  } finally {
    await rm(temporary, {recursive: true, force: true});
  }
  const {revision, entries} = JSON.parse(await readFile(join(root, 'data/smogon-formats.json'), 'utf8'));
  const official = new Map(entries.map(entry => [entry.id, entry]));
  const local = new Map(formats.map(format => [format.id, format]));
  const catalog = entries.map(entry => {
    const bundled = validation.get(entry.id) || local.get(entry.id);
    return {
      ...entry,
      teamSize: 0, pickedSize: 0, clauses: [], bans: [],
      ...bundled,
      name: entry.name.replace(/^\[Gen \d+\] /, ''),
      group: family(entry, local.get(entry.id)?.group),
      reference: !bundled,
    };
  });
  catalog.push(...formats.filter(format => !official.has(format.id)));
  await writeFile(join(outdir, 'formats.json'), JSON.stringify(formats.map(format => ({...format, group: family(official.get(format.id) || {id:format.id,section:''}, format.group)}))));
  await writeFile(join(outdir, 'smogon-catalog.json'), JSON.stringify({revision, entries: catalog}));
}

function family({id, section, generated}, fallback = 'smogon') {
  if (generated) return 'random';
  if (section === 'Champions') return 'champions';
  if (id.endsWith('customgame')) return 'custom';
  if (section.includes('National Dex')) return 'national';
  if (/vgc|battlestadium|bss|battlespot|stadium|battlefestival/.test(id)) return 'vgc';
  if (section === 'Draft') return 'draft';
  if (/Spotlight|Temporary Tour/.test(section)) return 'events';
  if (/Metagames|OMs|Pet Mods/.test(section)) return 'om';
  return fallback;
}
