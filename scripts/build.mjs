import { copyFile, cp, mkdir, rm } from 'node:fs/promises';

await rm('dist', { recursive: true, force: true });
await cp('site', 'dist', { recursive: true });
await mkdir('dist/vendor');
for (const filename of ['sql-wasm.js', 'sql-wasm.wasm']) {
  await copyFile(`node_modules/sql.js/dist/${filename}`, `dist/vendor/${filename}`);
}
await copyFile('node_modules/sql.js/LICENSE', 'dist/vendor/sql.js-LICENSE');

