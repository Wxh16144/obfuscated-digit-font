import { defineConfig } from '@rslib/core';

export default defineConfig({
  lib: [
    {
      format: 'esm',
      syntax: 'node 16',
      source: {
        entry: {
          index: './src/index.ts',
        },
      },
      output: {
        target: 'node',
        distPath: {
          root: './dist'
        },
      },
      dts: { bundle: true },
    },
    {
      format: 'esm',
      syntax: 'node 16',
      source: {
        entry: {
          cli: './src/cli.ts',
        },
      },
      banner:{
        js: '#!/usr/bin/env node\n',
      },
      output: {
        target: 'node',
        filename: {
          js: '[name].mjs',
        },
        distPath: {
          root: './dist',
        },
      },
    },
  ],
});