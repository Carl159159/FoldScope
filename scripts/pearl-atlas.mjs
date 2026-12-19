// Run from the FoldScope root after replacing the library or its cached models.
// Gallery sketches use local Cα traces (0.1 Å precision). The lab uses the original PDB.
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {validModel, pdbResidues} from '../server/library-core.mjs';

const entries = JSON.parse(await readFile('content/library/proteins.json', 'utf8'));
const models = JSON.parse(await readFile('content/library/models.json', 'utf8'));
const out = 'public/art/pearl-atlas';
await mkdir(out, {recursive:true});
const alphabet = 'ACDEFGHIKLMNPQRSTUVWY'; // Includes selenocysteine (U).
const counts = {};

for (const {id, sequence} of entries) {
  const model = models[id];
  if (model) {
    const pdb = await readFile(model.path, 'utf8');
    if (!validModel(pdb, sequence)) throw Error('Invalid model for ' + id);
    const trace = pdbResidues(pdb).flatMap(({x,y,z}) => [x,y,z].map(n => Math.round(n * 10)));
    await writeFile(out + '/' + id + '.json', JSON.stringify(trace));
  } else {
    const vector = Array(alphabet.length).fill(0);
    for (const code of sequence) {
      const index = alphabet.indexOf(code);
      if (index === -1) throw Error('Unrecognized amino acid in ' + id);
      vector[index]++;
    }
    counts[id] = vector;
  }
}
await writeFile(out + '/composition.json', JSON.stringify({alphabet, counts}));
console.log(Object.keys(models).length, 'backbone traces,', Object.keys(counts).length, 'composition profiles');
