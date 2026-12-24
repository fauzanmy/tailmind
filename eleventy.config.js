/**
 * Eleventy configuration for Tailmind
 * https://www.11ty.dev/docs/config/
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { compile, optimize } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { build as esbuild } from "esbuild";

const CSS_INPUT = "src/assets/css/tailwind.css";
const CSS_OUTPUT = "assets/css/style.css";
const CSS_OUTPUT_MIN = "assets/css/style.min.css";
const JS_INPUT = "src/assets/js/main-module.js";
const JS_BUNDLE = "assets/js/main.js";
const ICON_SPRITE = "src/assets/icons/icons.svg";

/**
 * Release build (`pnpm build:release`, scripts/release.js): written to dist/ so it opens from file://
 * without a server. Every URL is relative, the scripts are one minified classic bundle (no ES
 * modules, so the module sources are not copied) and the icon sprite is inlined in each page,
 * since browsers block modules and external <use> sprites on file://. Both style.css and
 * style.min.css are built; pages load the readable style.css.
 */
const RELEASE = process.env.TAILMIND_RELEASE === "1";

/** Header comment for the compiled stylesheet, from package.json */
async function cssBanner() {
	const pkg = JSON.parse(await readFile("package.json", "utf8"));
	return `/*!
 *   Tailmind v${pkg.version}
 *   Author: ${pkg.author}
 *   Website: ${pkg.homepage}
 *   License: Open source - ${pkg.license} <https://opensource.org/licenses/${pkg.license}>
 */
`;
}

/**
 * Compile Tailwind the same way @tailwindcss/cli does: compile, scan the sources, build.
 * Writes style.css (readable) and style.min.css (minified, for production), both with the banner.
 */
async function buildCss(outputDir) {
	const input = path.resolve(CSS_INPUT);
	const base = path.dirname(input);
	const compiler = await compile(await readFile(input, "utf8"), { base, onDependency() {} });
	const root =
		compiler.root === "none" ? [] :
		compiler.root === null ? [{ base, pattern: "**/*", negated: false }] :
		[{ ...compiler.root, negated: false }];
	const scanner = new Scanner({ sources: [...root, ...compiler.sources] });
	const css = compiler.build(scanner.scan());

	const min = optimize(css, { file: input, minify: true }).code;

	const banner = await cssBanner();
	// Release: url(/assets/…) relative to the stylesheet in assets/css/
	const relative = (code) => (RELEASE ? code.replaceAll(/url\((["']?)\/assets\//g, "url($1../") : code);
	await mkdir(path.join(outputDir, path.dirname(CSS_OUTPUT)), { recursive: true });
	await writeFile(path.join(outputDir, CSS_OUTPUT), banner + relative(css));
	await writeFile(path.join(outputDir, CSS_OUTPUT_MIN), banner + relative(min));
}

/** Release: main-module.js and every module it imports as one minified classic script */
async function buildJs(outputDir) {
	await esbuild({
		entryPoints: [JS_INPUT],
		outfile: path.join(outputDir, JS_BUNDLE),
		bundle: true,
		format: "iife",
		target: "es2022",
		minify: true,
		legalComments: "none",
		banner: { js: await cssBanner() },
		logLevel: "warning",
	});
}

/** Root-relative URL ("/forms/elements/") to one relative to the page, ending in a file for file:// */
function relativeUrl(url, pageUrl) {
	if (!url.startsWith("/") || url.startsWith("//")) return url;
	const [, pathname, rest = ""] = url.match(/^([^?#]*)(.*)$/);
	const target = pathname.endsWith("/") ? pathname + "index.html" : pathname;
	const pageDir = pageUrl.endsWith("/") ? pageUrl : path.posix.dirname(pageUrl);
	return path.posix.relative(pageDir, target) + rest;
}

export default function (eleventyConfig) {
	// Static assets. The release ships only the bundle (assets/js/main.js), not the module sources
	if (!RELEASE) eleventyConfig.addPassthroughCopy("src/assets/js");
	eleventyConfig.addPassthroughCopy("src/assets/fonts");
	eleventyConfig.addPassthroughCopy("src/assets/icons");
	eleventyConfig.addPassthroughCopy("src/assets/images");

	// Vendor libraries from node_modules, served from /assets/vendor
	// Chart.js (MIT): loaded only on pages with charts, by assets/js/components/charts.js
	eleventyConfig.addPassthroughCopy({
		"node_modules/chart.js/dist/chart.umd.min.js": "assets/vendor/chart.js/chart.umd.min.js",
		"node_modules/chart.js/LICENSE.md": "assets/vendor/chart.js/LICENSE.md",
	});

	// Stylesheet the pages load: readable style.css on the dev server and in the release,
	// style.min.css in a build
	eleventyConfig.addGlobalData("stylesheet", () =>
		"/" + (process.env.ELEVENTY_RUN_MODE === "serve" || RELEASE ? CSS_OUTPUT : CSS_OUTPUT_MIN),
	);

	if (RELEASE) {
		// Every root-relative URL in a, link, script, img, form… becomes relative to its page
		eleventyConfig.htmlTransformer.addUrlTransform("html", function (url) {
			return relativeUrl(url.trim(), this.url);
		});

		// The classic bundle in place of the module, and the sprite inlined after <body>
		eleventyConfig.addTransform("release", async function (content) {
			if (!this.page.outputPath?.endsWith(".html")) return content;
			const sprite = (await readFile(ICON_SPRITE, "utf8"))
				.replace(/^\s*<svg\b/, '<svg id="icon-sprite" aria-hidden="true" style="display:none"');
			return content
				.replaceAll(/<script type="module" src="[^"]*assets\/js\/main-module\.js"><\/script>/g, `<script src="${relativeUrl("/" + JS_BUNDLE, this.page.url)}" defer></script>`)
				.replaceAll(/href="\/assets\/icons\/icons\.svg#/g, 'href="#')
				.replace(/<body\b[^>]*>/, (body) => `${body}\n${sprite}`);
		});
	}

	// Current year, e.g. for the copyright line
	eleventyConfig.addGlobalData("year", () => new Date().getFullYear());

	// True when one of the nav children links to the current page (opens its group)
	eleventyConfig.addFilter("hasCurrent", (children = [], url) =>
		children.some((child) => child.url === url),
	);

	// Tailwind CSS: compiled by Eleventy itself on every build, so any build command
	// (`pnpm build`, `npx @11ty/eleventy`, a hosting preset) produces assets/css/style.css.
	// Each rebuild rescans the templates and scripts for class names.
	eleventyConfig.addWatchTarget("src/assets/css/");
	eleventyConfig.on("eleventy.before", async ({ directories }) => {
		await buildCss(directories.output);
		if (RELEASE) await buildJs(directories.output);
	});

	return {
		dir: {
			input: "src",
			includes: "_includes",
			data: "_data",
			output: RELEASE ? "dist" : "_site",
		},
		templateFormats: ["njk", "md", "html"],
		htmlTemplateEngine: "njk",
		markdownTemplateEngine: "njk",
	};
}
