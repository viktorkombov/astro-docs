// @ts-check
import { createDocsSite } from 'docs-template/integration';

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
	// Extra Astro options (markdown, image, build, …)
	markdown: { remarkPlugins: [] },
});
