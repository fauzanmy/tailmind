/**
 * URLs of files under assets/, worked out from where the main script was loaded.
 * They hold from any page depth, on a server and in the release build opened from file://.
 *
 *   assetUrl('vendor/chart.js/chart.umd.min.js')
 *   iconHref('chevron-right')
 *
 * Part of the Tailmind UI system.
 * (c) Tailmind — MIT License. See the LICENSE file for details.
 */

/** Folder the assets live in: the parent of assets/js/, where main-module.js or main.js is */
function assetsBase() {
	const script = document.querySelector('script[src*="assets/js/main"]');
	return script ? new URL('../', script.src) : new URL('/assets/', location.href);
}

export function assetUrl(path) {
	return new URL(path, assetsBase()).href;
}

/**
 * href for <use>: the sprite inlined in the page (#icon-sprite, release build)
 * or the external assets/icons/icons.svg.
 */
export function iconHref(name) {
	if (document.getElementById('icon-sprite')) return `#${name}`;
	return `${assetUrl('icons/icons.svg')}#${name}`;
}
