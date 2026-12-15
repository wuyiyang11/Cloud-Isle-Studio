import { copyFileSync } from 'node:fs';
import { build } from 'esbuild';

// Keep the standalone LAN server in sync with the client and locked dependencies.
copyFileSync('app/grid.js', 'release/system/grid.mjs');
copyFileSync('public/favicon.svg', 'release/system/favicon.svg');
copyFileSync('node_modules/qrcode-generator/qrcode.js', 'release/system/qrcode.cjs');

await build({
  stdin: {
    contents: "export {world} from './app/world.js';export {transact,starter} from './app/survival.js';",
    resolveDir: process.cwd(),
    loader: 'js'
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: 'release/system/rules.mjs'
});
