// @ts-check
import path from 'node:path';
import { createDocsSite } from 'docs-template/integration';
import { generateGridTopics, normalizeImagePaths } from './src/generate-grids.mjs';

// Language selection: LANG_CODE env var → default 'en'
const lang    = process.env.LANG_CODE ?? 'en';
const navLang = lang === 'jp' ? 'ja' : 'en';

console.log(`[astro.config] lang: ${lang}`);

// Generate grid-specific pages from grids_templates/ before Astro starts.
generateGridTopics(path.resolve(`./src/content/${lang}/components`), path.resolve('./src/grids_templates'));
// Rewrite relative ../images/ paths to /images/ so Astro can resolve them from public/.
normalizeImagePaths(path.resolve(`./src/content/${lang}/components`));

// https://astro.build/config
export default createDocsSite({
	site: 'https://my-org.github.io/my-docs',
	title: 'My Library',
	description: 'Reference docs for My Library.',
	platform: 'angular',   // drives CDN head entries + nav prefetch
	navLang,
	mode: 'dev',
	source: {
		tocPath: `./src/content/${lang}/toc.json`,
		docsDir: `./src/content/${lang}/components`,
	},
	sidebar: { exclude: [/^internal\//] },   // optional TOC excludes
	head: [                                   // extra <head> entries after platform ones
	],
	// Extra Starlight options (logo, social, editLink, customCss, …)
	starlight: {
		logo: { src: './public/favicon.svg' },
	},
	// Disable Astro image optimization — images are served statically from public/
	image: { service: { entrypoint: 'astro/assets/services/noop' } },
	// Extra Astro options (markdown, image, build, …)
	markdown: { remarkPlugins: [] },
});
