import {readFile, writeFile} from 'node:fs/promises';
import ts from 'typescript';

const [source, revision] = process.argv.slice(2);
if (!source || !/^[a-f0-9]{40}$/.test(revision ?? '')) {
  throw new Error('Usage: node smogon-catalog.mjs <upstream config/formats.ts> <commit SHA>');
}
const file = ts.createSourceFile(source, await readFile(source, 'utf8'), ts.ScriptTarget.Latest, true);
const formats = file.statements.filter(ts.isVariableStatement)
  .flatMap(statement => [...statement.declarationList.declarations]).find(declaration => declaration.name.getText(file) === 'Formats');
if (!formats?.initializer || !ts.isArrayLiteralExpression(formats.initializer)) throw new Error('Missing Formats array');
const entries = [];
const seen = new Set();
let section = '';
for (const entry of formats.initializer.elements) {
  if (!ts.isObjectLiteralExpression(entry)) throw new Error('Unexpected format declaration');
  const fields = new Map(entry.properties.filter(ts.isPropertyAssignment).map(prop => [prop.name.getText(file), prop.initializer]));
  const value = key => {
    const field = fields.get(key);
    if (!field) return undefined;
    if (!ts.isStringLiteralLike(field)) throw new Error('Expected literal: ' + key);
    return field.text;
  };
  if (fields.has('section')) section = value('section');
  const name = value('name');
  if (!name) continue;
  const id = name.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (seen.has(id)) throw new Error('Duplicate format: ' + id);
  seen.add(id);
  const generation = Number(name.match(/^\[Gen (\d+)/)?.[1] ?? value('mod')?.match(/^gen(\d+)/)?.[1]);
  if (!generation) throw new Error('Unknown generation: ' + name);
  entries.push({id, name, section, generation, game: value('gameType') || 'singles', generated: !!value('team')});
}
await writeFile(new URL('./data/smogon-formats.json', import.meta.url), JSON.stringify({revision, entries}, null, 1) + '\n');
console.log(entries.length + ' official formats');
