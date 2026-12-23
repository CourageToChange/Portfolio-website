// Rebuilds site/vendor/three/three-170-trim.min.js: the official three.js 0.170.0 with only the parts the site uses.
// Only needed when a model starts using a new part of three.js, or when three.js itself is updated. Run it in an empty
// folder, so nothing is installed in the repo:
//   npm init -y && npm i three@0.170.0 esbuild@0.25.10 && node <repo>/scripts/trim-three.mjs <repo>/site
// The names are read from the models themselves (T.Mesh, T.Color, ...), so there is no list to keep in step.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const site = path.resolve(process.argv[2]);
const names = new Set();
for (const f of fs.readdirSync(site).filter((n) => n.endsWith('.js'))) {
  for (const m of fs.readFileSync(path.join(site, f), 'utf8').matchAll(/\bT\.([A-Z][A-Za-z0-9]+)/g)) names.add(m[1]);
}
fs.writeFileSync('entry.mjs', `export { ${[...names].sort().join(', ')} } from 'three';\n`);
const esbuild = createRequire(path.resolve('package.json'))('esbuild');
const out = path.join(site, 'vendor/three/three-170-trim.min.js');
await esbuild.build({ entryPoints: ['entry.mjs'], bundle: true, format: 'esm', minify: true, target: 'es2022', legalComments: 'inline', outfile: out });
console.log(names.size, 'parts,', fs.statSync(out).size, 'bytes');
