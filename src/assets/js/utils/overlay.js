/**
 * Overlay: one shared backdrop (#overlay) for anything that needs the page dimmed behind it,
 * such as a modal or the sidebar on small screens.
 *
 * Several parts of the page can ask for the overlay at the same time. Each one is an "owner";
 * the overlay stays visible until every owner has released it. While it is visible the page
 * behind it does not scroll (html.overlay-active, see overlay.css).
 *
 * Usage:
 *   import { showOverlay, hideOverlay, onOverlayClick } from '../utils/overlay.js';
 *   showOverlay(panel);                    // panel opens
 *   hideOverlay(panel);                    // panel closes
 *   onOverlayClick(() => closePanel());    // click on the empty backdrop
 *
 * Markup (once, in the base layout):
 *   <div id="overlay" class="overlay hidden" aria-hidden="true"></div>
 *
 * Part of the Tailmind UI system.
 * (c) Tailmind — MIT License. See the LICENSE file for details.
 */

const owners = new Set();

function update() {
	const visible = owners.size > 0;
	const overlay = document.getElementById('overlay');

	overlay?.classList.toggle('hidden', !visible);
	document.documentElement.classList.toggle('overlay-active', visible);
}

export function showOverlay(owner) {
	owners.add(owner);
	update();
}

export function hideOverlay(owner) {
	if (owners.delete(owner)) {
		update();
	}
}

export function isOverlayVisible() {
	return owners.size > 0;
}

// Run handler when the backdrop itself is clicked
export function onOverlayClick(handler) {
	document.addEventListener('click', (event) => {
		if (event.target.closest('#overlay')) {
			handler(event);
		}
	});
}
