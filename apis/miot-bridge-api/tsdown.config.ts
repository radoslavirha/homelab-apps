import { esmConfig } from '@radoslavirha/config-tsdown';
import { defineConfig } from 'tsdown';

export default defineConfig({
    ...esmConfig,
    // One output file per source file, without the tests and their helpers.
    entry: ['src/**/*.ts', '!src/**/*.{spec,d}.ts', '!src/test/**'],
    unbundle: true,
    outDir: 'dist',
    // `.js`, as the image's CMD and the commands name the files.
    fixedExtension: false,
    dts: false
});
