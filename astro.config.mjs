// @ts-check
import path from 'node:path';
import { createDocsSite } from 'docs-template/integration';
import { generateGridTopics, normalizeImagePaths } from './src/generate-grids.mjs';

// Generate grid-specific pages from grids_templates/ before Astro starts.
generateGridTopics(path.resolve('./src/content/docs'));
// Rewrite relative ../images/ paths to /images/ so Astro can resolve them from public/.
normalizeImagePaths(path.resolve('./src/content/docs'));

// https://astro.build/config
export default createDocsSite({
	site: 'https://my-org.github.io/my-docs',
	title: 'My Library',
	description: 'Reference docs for My Library.',
	platform: 'angular',   // drives CDN head entries + nav prefetch
	navLang: 'en',         // 'en' | 'ja' | 'kr'
	source: {
		tocPath: './src/content/docs/toc.json',
		docsDir: './src/content/docs',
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
