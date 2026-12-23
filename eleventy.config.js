/**
 * Eleventy configuration for Tailmind
 * https://www.11ty.dev/docs/config/
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { compile, optimize } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";

const CSS_INPUT = "src/assets/css/tailwind.css";
const CSS_OUTPUT = "assets/css/style.css";
const CSS_OUTPUT_MIN = "assets/css/style.min.css";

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
	await mkdir(path.join(outputDir, path.dirname(CSS_OUTPUT)), { recursive: true });
	await writeFile(path.join(outputDir, CSS_OUTPUT), banner + css);
	await writeFile(path.join(outputDir, CSS_OUTPUT_MIN), banner + min);
}

export default function (eleventyConfig) {
	// Static assets
	eleventyConfig.addPassthroughCopy("src/assets/js");
	eleventyConfig.addPassthroughCopy("src/assets/fonts");
	eleventyConfig.addPassthroughCopy("src/assets/icons");
	eleventyConfig.addPassthroughCopy("src/assets/images");

	// Vendor libraries from node_modules, served from /assets/vendor
	// Chart.js (MIT): loaded only on pages with charts, by assets/js/components/charts.js
	eleventyConfig.addPassthroughCopy({
		"node_modules/chart.js/dist/chart.umd.min.js": "assets/vendor/chart.js/chart.umd.min.js",
		"node_modules/chart.js/LICENSE.md": "assets/vendor/chart.js/LICENSE.md",
	});

	// Stylesheet the pages load: readable style.css on the dev server, style.min.css in a build
	eleventyConfig.addGlobalData("stylesheet", () =>
		"/" + (process.env.ELEVENTY_RUN_MODE === "serve" ? CSS_OUTPUT : CSS_OUTPUT_MIN),
	);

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
	eleventyConfig.on("eleventy.before", ({ directories }) => buildCss(directories.output));

	return {
		dir: {
			input: "src",
			includes: "_includes",
			data: "_data",
			output: "_site",
		},
		templateFormats: ["njk", "md", "html"],
		htmlTemplateEngine: "njk",
		markdownTemplateEngine: "njk",
	};
}
