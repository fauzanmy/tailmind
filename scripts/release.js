/**
 * Release build: `pnpm build:release`
 *
 * 1. Builds the site into dist/ in release mode (see RELEASE in eleventy.config.js):
 *    relative URLs, one classic script, inlined icon sprite, readable style.css,
 *    so dist/index.html opens straight from file://.
 * 2. Zips it as release/tailmind-<version>.zip, everything under a tailmind-<version>/ folder,
 *    with LICENSE and README.md, ready to attach to a GitHub release.
 */
import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { crc32, deflateRawSync } from "node:zlib";

process.env.TAILMIND_RELEASE = "1";
const { default: Eleventy } = await import("@11ty/eleventy");

const OUTPUT = "dist";
const RELEASE_DIR = "release";
const EXTRA_FILES = ["LICENSE", "README.md"];

const pkg = JSON.parse(await readFile("package.json", "utf8"));
const name = `${pkg.name}-${pkg.version}`;

await rm(OUTPUT, { recursive: true, force: true });
const eleventy = new Eleventy();
await eleventy.write();

// Files to zip: [path in the zip, path on disk]
async function walk(dir) {
	const entries = await readdir(dir, { withFileTypes: true });
	const files = await Promise.all(
		entries.map((entry) => {
			const full = path.join(dir, entry.name);
			return entry.isDirectory() ? walk(full) : [full];
		}),
	);
	return files.flat();
}
const files = [
	...(await walk(OUTPUT)).map((file) => [path.relative(OUTPUT, file), file]),
	...EXTRA_FILES.map((file) => [file, file]),
].map(([inZip, onDisk]) => [`${name}/${inZip.split(path.sep).join("/")}`, onDisk]);

// Minimal zip writer (deflate, no zip64): enough for a template of a few MB
function dosTime(date) {
	return {
		time: (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1),
		date: ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
	};
}

const local = [];
const central = [];
let offset = 0;

for (const [entryName, file] of files.sort(([a], [b]) => a.localeCompare(b))) {
	const data = await readFile(file);
	const deflated = deflateRawSync(data, { level: 9 });
	const stored = deflated.length >= data.length;
	const body = stored ? data : deflated;
	const nameBytes = Buffer.from(entryName, "utf8");
	const { time, date } = dosTime((await stat(file)).mtime);
	const crc = crc32(data);

	const header = Buffer.alloc(30);
	header.writeUInt32LE(0x04034b50, 0);
	header.writeUInt16LE(20, 4); // version needed
	header.writeUInt16LE(0x0800, 6); // UTF-8 names
	header.writeUInt16LE(stored ? 0 : 8, 8);
	header.writeUInt16LE(time, 10);
	header.writeUInt16LE(date, 12);
	header.writeUInt32LE(crc, 14);
	header.writeUInt32LE(body.length, 18);
	header.writeUInt32LE(data.length, 22);
	header.writeUInt16LE(nameBytes.length, 26);
	local.push(header, nameBytes, body);

	const entry = Buffer.alloc(46);
	entry.writeUInt32LE(0x02014b50, 0);
	entry.writeUInt16LE(20, 4); // version made by
	entry.writeUInt16LE(20, 6);
	entry.writeUInt16LE(0x0800, 8);
	entry.writeUInt16LE(stored ? 0 : 8, 10);
	entry.writeUInt16LE(time, 12);
	entry.writeUInt16LE(date, 14);
	entry.writeUInt32LE(crc, 16);
	entry.writeUInt32LE(body.length, 20);
	entry.writeUInt32LE(data.length, 24);
	entry.writeUInt16LE(nameBytes.length, 28);
	entry.writeUInt32LE(offset, 42);
	central.push(entry, nameBytes);

	offset += header.length + nameBytes.length + body.length;
}

const centralSize = central.reduce((sum, buf) => sum + buf.length, 0);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0);
end.writeUInt16LE(files.length, 8);
end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(centralSize, 12);
end.writeUInt32LE(offset, 16);

await mkdir(RELEASE_DIR, { recursive: true });
const zipPath = path.join(RELEASE_DIR, `${name}.zip`);
await writeFile(zipPath, Buffer.concat([...local, ...central, end]));

const size = (offset + centralSize + end.length) / 1024;
console.log(`[release] ${files.length} files → ${zipPath} (${size.toFixed(0)} KB)`);
