/**
 * Prepend the Tailmind docblock to the compiled stylesheet.
 * Values come from package.json, so the banner follows each version bump.
 * Usage: node scripts/css-banner.js [file]  (default: _site/assets/css/style.css)
 */
import { readFileSync, writeFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const file = process.argv[2] ?? "_site/assets/css/style.css";

const banner = `/*!
 *   Tailmind v${pkg.version}
 *   Author: ${pkg.author}
 *   Website: ${pkg.homepage}
 *   License: Open source - ${pkg.license} <https://opensource.org/licenses/${pkg.license}>
 */
`;

const css = readFileSync(file, "utf8");
if (!css.startsWith("/*!\n *   Tailmind")) writeFileSync(file, banner + css);
