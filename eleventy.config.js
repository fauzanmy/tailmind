/**
 * Eleventy configuration for Tailmind
 * https://www.11ty.dev/docs/config/
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";

const CSS_INPUT = "src/assets/css/tailwind.css";
const CSS_OUTPUT = "assets/css/style.css";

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

/** Compile Tailwind the same way @tailwindcss/cli does: compile, scan the sources, build */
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

	const output = path.join(outputDir, CSS_OUTPUT);
	await mkdir(path.dirname(output), { recursive: true });
	await writeFile(output, (await cssBanner()) + css);
}

export default function (eleventyConfig) {
	// Static assets
	eleventyConfig.addPassthroughCopy({ public: "/" });
	eleventyConfig.addPassthroughCopy("src/assets/js");
	eleventyConfig.addPassthroughCopy("src/assets/fonts");
	eleventyConfig.addPassthroughCopy("src/assets/icons");

	// Vendor libraries from node_modules, served from /assets/vendor
	// Chart.js (MIT): loaded only on pages with charts, by assets/js/components/charts.js
	eleventyConfig.addPassthroughCopy({
		"node_modules/chart.js/dist/chart.umd.min.js": "assets/vendor/chart.js/chart.umd.min.js",
		"node_modules/chart.js/LICENSE.md": "assets/vendor/chart.js/LICENSE.md",
	});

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
