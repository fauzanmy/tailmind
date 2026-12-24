/**
 * Notifications: unread state for a notification list (the header dropdown).
 *
 *   <div data-notifications>
 *     <button aria-label="Notifications, 3 unread" data-label="Notifications">… <span data-notification-count>3</span></button>
 *     <span data-unread-badge><span data-unread-count>3</span> new</span>
 *     <button data-mark-all-read>Mark all as read</button>
 *     <a class="notification-item" data-unread>… <span data-unread-label>Unread</span></a>
 *   </div>
 *
 * - Opening an unread item marks it read; "Mark all as read" marks them all.
 * - The counts, the "new" badge and the bell's label follow the number of [data-unread] items;
 *   the bell's count hides at 0.
 * - Each change fires "notifications:change" on the container with event.detail.unread,
 *   so the app can tell the server (e.g. a POST to a CodeIgniter route).
 *
 * Part of the Tailmind UI system.
 * (c) Tailmind — MIT License. See the LICENSE file for details.
 */

function sync(container) {
	const unread = container.querySelectorAll('.notification-item[data-unread]').length;

	container.querySelectorAll('[data-notification-count], [data-unread-count]').forEach((count) => {
		count.textContent = String(unread);
	});
	container.querySelectorAll('[data-notification-count], [data-unread-badge]').forEach((badge) => {
		badge.classList.toggle('hidden', unread === 0);
	});
	container.querySelectorAll('[data-mark-all-read]').forEach((button) => {
		button.disabled = unread === 0;
	});
	container.querySelectorAll('[data-label]').forEach((button) => {
		button.setAttribute('aria-label', unread ? `${button.dataset.label}, ${unread} unread` : button.dataset.label);
	});

	container.dispatchEvent(new CustomEvent('notifications:change', { bubbles: true, detail: { unread } }));
}

function markRead(item) {
	item.removeAttribute('data-unread');
	const label = item.querySelector('[data-unread-label]');
	if (label) label.textContent = '';
}

document.querySelectorAll('[data-notifications]').forEach(sync);

document.addEventListener('click', (event) => {
	const container = event.target.closest('[data-notifications]');
	if (!container) return;

	if (event.target.closest('[data-mark-all-read]')) {
		container.querySelectorAll('.notification-item[data-unread]').forEach(markRead);
		sync(container);
		return;
	}

	const item = event.target.closest('.notification-item[data-unread]');
	if (item) {
		markRead(item);
		sync(container);
	}
});
