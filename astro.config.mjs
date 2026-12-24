import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { readFileSync } from 'node:fs';
import { remarkMermaid } from './src/utils/remark-mermaid.mjs';

const spiceGrammar = JSON.parse(
  readFileSync(new URL('./src/utils/grammars/spice.json', import.meta.url), 'utf8')
);
const verilogaGrammar = JSON.parse(
  readFileSync(new URL('./src/utils/grammars/veriloga.json', import.meta.url), 'utf8')
);

export default defineConfig({
  site: 'https://ghanem-ic.github.io',
  base: '/',
  output: 'static',
  trailingSlash: 'ignore',
  integrations: [
    mdx(),
    sitemap(),
  ],
  markdown: {
    remarkPlugins: [remarkMermaid, remarkMath],
    rehypePlugins: [
      [
        rehypeKatex,
        {
          strict: false,
          trust: false,
        },
      ],
    ],
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark-dimmed',
      },
      defaultColor: false,
      langs: [
        spiceGrammar,
        verilogaGrammar,
      ],
      langAlias: {
        'verilog-a': 'veriloga',
        va: 'veriloga',
        systemverilog: 'system-verilog',
        sv: 'system-verilog',
        skill: 'scheme',
        ocean: 'scheme',
        cir: 'spice',
        scs: 'spice',
        spectre: 'spice',
      },
      wrap: false,
    },
  },
});
