// Writes the library's stylesheets to dist/: styles.css (every stylesheet, @imports inlined in
// order) and field-state.css (the disabled / invalid states alone).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const src = resolve(root, 'src');
const dist = resolve(root, 'dist');

/** the file's text with each `@import './x.css';` replaced by that file's (inlined) text */
function inline(file, seen = new Set()) {
  if (seen.has(file)) return '';
  seen.add(file);
  const text = readFileSync(file, 'utf8');
  return text.replace(/^@import\s+['"](.+?)['"];\s*$/gm, (_, rel) =>
    inline(resolve(dirname(file), rel), seen),
  );
}

mkdirSync(dist, { recursive: true });
writeFileSync(resolve(dist, 'styles.css'), inline(resolve(src, 'styles.css')));
writeFileSync(resolve(dist, 'field-state.css'), readFileSync(resolve(src, 'field-state.css')));
console.log('css: dist/styles.css, dist/field-state.css');
