/**
 * Eleventy configuration for Tailmind
 * https://www.11ty.dev/docs/config/
 */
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

	// Tailwind CSS is compiled separately by @tailwindcss/cli into _site/assets/css.
	// Let the dev server reload when that output changes.
	eleventyConfig.setServerOptions({
		watch: ["_site/assets/css/**/*.css"],
	});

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
