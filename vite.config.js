import {defineConfig} from 'vite';
import {cpSync} from 'node:fs';
import {resolve} from 'node:path';
export default defineConfig({base:'./',plugins:[{name:'copy-game-assets',closeBundle(){cpSync(resolve('assets'),resolve('dist/assets'),{recursive:true});}}]});
