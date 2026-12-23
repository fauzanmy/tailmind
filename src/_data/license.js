/**
 * The project's LICENSE file as text, for the License page (so the page never drifts from the file).
 */
import { readFileSync } from "node:fs";

export default function () {
	return readFileSync(new URL("../../LICENSE", import.meta.url), "utf8").trim();
}
