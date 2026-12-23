/**
 * Alert dismiss: removes an .alert when its .alert-close button is clicked.
 * One delegated listener, so alerts added later work too.
 *
 * Usage:
 *   <div class="alert alert-info" role="status">
 *     …
 *     <button class="alert-close" type="button" aria-label="Close">…</button>
 *   </div>
 *
 * Part of the Tailmind UI system.
 * (c) Tailmind — MIT License. See the LICENSE file for details.
 */

document.addEventListener('click', (event) => {
	const button = event.target.closest('.alert-close');

	if (!button) {
		return;
	}

	button.closest('.alert')?.remove();
});
