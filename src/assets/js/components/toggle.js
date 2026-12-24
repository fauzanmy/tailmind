/*
 * Script name  : Toggle Button with dismiss Close
 * Description  : This script enables smooth toggling (open/close) of elements when buttons are clicked,
 *                while ensuring that only one element is open at a time. It also adds functionality to
 *                close open elements when clicking outside or on a dismiss element.
 * Version      : 0.10.1
 * Author       : Fauzan My
 * Date         : 2024-10-08
 * Last Update  : 2026-12-23
 * License      : MIT
 *
 * Features:
 * 1. Smooth open/close transitions for elements controlled by buttons with the class 'toggle-button'.
 * 2. Allows toggling multiple target elements using a 'data-target' attribute.
 * 3. Automatically closes other open elements when clicking outside.
 * 4. Supports focusing input fields (like search bars) when opened.
 * 5. Closes elements when a dismiss element is clicked.
 * 6. Uses a single delegated click listener for all toggle events.
 * 7. Uses Tailwind's 'hidden' utility class as the visibility state.
 * 8. Keeps aria-expanded and aria-hidden in sync for accessibility.
 * 9. Escape closes open elements and returns focus to the trigger.
 * 10. Keyboard navigation for dropdown menus (.dropdown-item):
 *     ArrowDown/ArrowUp move between items, Home/End jump to the first/last item,
 *     ArrowDown/ArrowUp on a closed trigger opens the menu, and Tab out of the menu closes it.
 *     Opening with Enter/Space focuses the first item; items with aria-disabled="true" are skipped.
 * 11. Shared overlay: a target with 'data-overlay' shows the page overlay while it is open.
 *     Clicking the overlay closes it (it counts as a click outside).
 * 12. Dialogs (role="dialog"): focus moves into the dialog on open, Tab stays inside it,
 *     and focus returns to the trigger when it closes.
 *
 * Usage:
 * - Add the class 'toggle-button' to the trigger element.
 * - Set 'data-target' with one or more target IDs (space separated).
 * - Each target must have 'data-toggle-target' and be hidden by default:
 *     <nav id="main-navigation" class="hidden" data-toggle-target>...</nav>
 * - Add the class 'dismiss' to any element that should close targets.
 *   Optionally add 'data-target' to close only specific targets.
 * - Add 'data-overlay' to a target to dim the page behind it (uses assets/js/utils/overlay.js):
 *     <div id="my-modal" class="modal hidden" role="dialog" aria-modal="true" data-toggle-target data-overlay>…</div>
 *
 * Changelog:
 * - v0.10.1: Focus returns to the button that opened a target, when several buttons open the same one.
 * - v0.10.0: Shared overlay and dialog support.
 *      - Replaced the #overlay toggle target with 'data-overlay' on targets and the shared overlay module.
 *        The page is locked from scrolling through html.overlay-active instead of body overflow.
 *      - Dialogs get focus on open, keep Tab inside, and return focus to their trigger on close.
 *      - Any close (dismiss, outside click, overlay, Escape) returns focus to the trigger if focus was inside.
 * - v0.9.0: Added keyboard support.
 *      - Escape closes open elements and moves focus back to the trigger button.
 *      - Arrow keys, Home and End move focus between .dropdown-item elements.
 *      - Opening a menu from the keyboard focuses its first item; Tab out of a menu closes it.
 * - v0.8.0: Refactored toggle system and improved accessibility.
 *      - Replaced custom 'open/close' classes with Tailwind's 'hidden' utility.
 *      - Added support for multiple target groups and scoped dismiss actions.
 *      - Consolidated all events into a single delegated click listener.
 *      - Improved close logic, overlay handling, and ARIA state synchronization.
 * - v0.7.0: Added support for handling body overflow when an overlay is active.
 *      - Introduced a new function `handleOverlayState` that checks the state of an element with ID `overlay`.
 *      - If the `overlay` element has the class `open`, the body element's overflow is set to `hidden` to prevent scrolling.
 *      - If the `overlay` element has the class `close`, the body element's overflow is reset to its default.
 *      - `handleOverlayState` is called within the `toggleElement` function and the click event listener to ensure consistent state management.
 * - v0.6.0: Added support for closing elements when clicking on an dismiss element.
 * - v0.5.0: Implemented smooth toggle transitions and focus handling for search inputs.
 * - v0.4.0: Basic toggling logic for open/close elements.
 */

import { showOverlay, hideOverlay } from '../utils/overlay.js';

// Selector for elements currently visible (i.e. carrying data-toggle-target but NOT 'hidden')
const OPEN_TOGGLE_SELECTOR = '[data-toggle-target]:not(.hidden)';

// Menu items reachable with the arrow keys (disabled ones are skipped)
const MENU_ITEM_SELECTOR = '.dropdown-item:not([aria-disabled="true"])';

// Elements that can take keyboard focus inside a dialog
const FOCUSABLE_SELECTOR = [
	'a[href]', 'button:not([disabled])', 'input:not([disabled]):not([type="hidden"])',
	'select:not([disabled])', 'textarea:not([disabled])', '[tabindex]:not([tabindex="-1"])',
].join(',');

function getFocusable(container) {
	return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR))
		.filter((element) => element.getClientRects().length > 0 && element.getAttribute('aria-disabled') !== 'true');
}

// The open dialog on top (the last one in the DOM)
function getOpenDialog() {
	const dialogs = document.querySelectorAll('[data-toggle-target][role="dialog"]:not(.hidden)');
	return dialogs[dialogs.length - 1] ?? null;
}

// Move focus into a dialog: [data-autofocus] first, otherwise the first focusable element
function focusDialog(dialog) {
	const target = dialog.querySelector('[data-autofocus]') ?? getFocusable(dialog)[0] ?? dialog;
	if (target === dialog && !dialog.hasAttribute('tabindex')) {
		dialog.setAttribute('tabindex', '-1');
	}
	target.focus();
}

// Show the shared overlay for every open target with data-overlay, hide it for closed ones
function syncOverlay() {
	document.querySelectorAll('[data-toggle-target][data-overlay]').forEach((element) => {
		if (element.classList.contains('hidden')) {
			hideOverlay(element);
		} else {
			showOverlay(element);
		}
	});
}

// After closing: if focus was inside a closed element, give it back to that element's trigger
function restoreFocus(closedElements) {
	const active = document.activeElement;
	const owner = closedElements.find((element) => element.contains(active));
	if (owner) {
		findTrigger(owner)?.focus();
	}
}

// The button that last opened each target: several buttons can open the same modal
const openedBy = new WeakMap();

// Find the trigger button that controls an element: the one that opened it, else the first match
function findTrigger(element) {
	const opener = openedBy.get(element);
	if (opener?.isConnected && opener.getClientRects().length > 0) return opener;
	if (!element.id) return null;
	return document.querySelector(`.toggle-button[data-target~="${CSS.escape(element.id)}"]`);
}

function getTargets(button) {
	return button
		.getAttribute('data-target')
		.split(' ')
		.filter(Boolean)
		.map((targetId) => document.getElementById(targetId))
		.filter(Boolean);
}

// Visible menu items inside a container, in DOM order
function getMenuItems(container) {
	return Array.from(container.querySelectorAll(MENU_ITEM_SELECTOR))
		.filter((item) => item.getClientRects().length > 0);
}

function hasMenu(elements) {
	return elements.some((element) => element.querySelector('.dropdown-item'));
}

// Focus the first or last menu item found in a group of targets
function focusMenuItem(targetElements, position) {
	const items = targetElements.flatMap(getMenuItems);
	const item = position === 'last' ? items[items.length - 1] : items[0];
	item?.focus();
	return Boolean(item);
}

// Function to toggle a GROUP of target elements together (all open or all close as one unit).
// This ensures multi-target buttons (e.g. data-target="navigation-mobile overlay") don't close
// each other when opening — only elements OUTSIDE the group are auto-closed.
// options.focusItem: 'first' or 'last' to focus a menu item after opening (keyboard use).
function toggleTargets(targetElements, triggerButton, options = {}) {
	if (targetElements.length === 0) return;

	const willOpen = targetElements[0].classList.contains('hidden');

	// Close all other currently open elements that are NOT part of this toggle group
	document.querySelectorAll(OPEN_TOGGLE_SELECTOR).forEach((element) => {
		if (!targetElements.includes(element)) {
			element.classList.add('hidden');
			element.setAttribute('aria-hidden', 'true');
		}
	});

	// Toggle every element in the group together, in sync
	targetElements.forEach((element) => {
		element.classList.toggle('hidden', !willOpen);
		element.setAttribute('aria-hidden', String(!willOpen));
	});

	if (triggerButton) {
		triggerButton.setAttribute('aria-expanded', String(willOpen));
		if (willOpen) targetElements.forEach((element) => openedBy.set(element, triggerButton));
	}

	syncOverlay();

	// Closed: give focus back to the trigger if it was inside
	if (!willOpen) {
		restoreFocus(targetElements);
		return;
	}

	// Opened a dialog: move focus into it
	const dialog = targetElements.find((element) => element.getAttribute('role') === 'dialog');
	if (dialog) {
		focusDialog(dialog);
		return;
	}

	// Opened from the keyboard: move focus into the menu
	if (willOpen && options.focusItem && focusMenuItem(targetElements, options.focusItem)) {
		return;
	}

	// Set focus to the input field when opening the search bar (checks the whole group)
	if (willOpen) {
		for (const element of targetElements) {
			const inputField = element.querySelector("input[type='search']");
			if (inputField) {
				inputField.focus();
				break;
			}
		}
	}
}

function closeAllOpenElements() {
	const openElements = Array.from(document.querySelectorAll(OPEN_TOGGLE_SELECTOR));
	openElements.forEach((element) => {
		element.classList.add('hidden');
		element.setAttribute('aria-hidden', 'true');
	});
	resetTriggerButtonsAriaExpanded(openElements);
	syncOverlay();
	restoreFocus(openElements);
}

// Close a SPECIFIC set of target elements (used by 'dismiss' triggers that carry their own
// data-target, e.g. a close/X button or the overlay itself), rather than closing everything open.
function closeTargets(targetElements) {
	if (targetElements.length === 0) return;
	targetElements.forEach((element) => {
		element.classList.add('hidden');
		element.setAttribute('aria-hidden', 'true');
	});
	resetTriggerButtonsAriaExpanded(targetElements);
	syncOverlay();
	restoreFocus(targetElements);
}

// Whenever elements get closed (by dismiss/outside-click), find any '.toggle-button' that
// controls one of those elements and reset its aria-expanded back to 'false' so the button
// state stays in sync even when the close happened via a different trigger (X button, overlay, etc).
function resetTriggerButtonsAriaExpanded(closedElements) {
	const closedIds = closedElements.map((element) => element.id).filter(Boolean);
	if (closedIds.length === 0) return;

	document.querySelectorAll('.toggle-button[data-target]').forEach((button) => {
		const buttonTargetIds = button.getAttribute('data-target').split(' ');
		if (buttonTargetIds.some((id) => closedIds.includes(id))) {
			button.setAttribute('aria-expanded', 'false');
		}
	});
}

// Single delegated listener handles: toggle-button clicks, outside clicks, and dismiss clicks.
document.addEventListener('click', function (event) {
	const toggleButton = event.target.closest('.toggle-button');

	if (toggleButton) {
		// event.detail is 0 when the click comes from Enter or Space, not from a pointer
		toggleTargets(getTargets(toggleButton), toggleButton, {
			focusItem: event.detail === 0 ? 'first' : null,
		});
		return;
	}

	// Close open elements when clicking outside of them
	const openElements = Array.from(document.querySelectorAll(OPEN_TOGGLE_SELECTOR));
	const clickedOutsideAllTargets = openElements.length > 0 && openElements.every((element) => {
		return !element.contains(event.target);
	});

	if (clickedOutsideAllTargets) {
		closeAllOpenElements();
		return;
	}

	// Close open elements when clicking on a dismiss trigger (button, overlay, icon inside it, etc.)
	const dismissTrigger = event.target.closest('.dismiss');
	if (dismissTrigger) {
		const targetAttr = dismissTrigger.getAttribute('data-target');
		if (targetAttr) {
			// Scoped close: only close the specific IDs listed on this dismiss trigger
			const targetIds = targetAttr.split(' ').filter(Boolean);
			const targetElements = targetIds.map((id) => document.getElementById(id)).filter(Boolean);
			closeTargets(targetElements);
		} else {
			// No data-target specified: fall back to closing everything currently open
			closeAllOpenElements();
		}
	}
});

// Keyboard: Escape closes, arrow keys / Home / End move through menu items.
document.addEventListener('keydown', function (event) {
	if (event.key === 'Escape') {
		const openElements = Array.from(document.querySelectorAll(OPEN_TOGGLE_SELECTOR));
		if (openElements.length === 0) return;

		// Return focus to the trigger if focus was inside an open element (or on its trigger)
		closeAllOpenElements();
		return;
	}

	// Keep Tab inside the open dialog
	if (event.key === 'Tab') {
		const dialog = getOpenDialog();
		if (!dialog) return;

		const focusable = getFocusable(dialog);
		if (focusable.length === 0) {
			event.preventDefault();
			return;
		}

		const first = focusable[0];
		const last = focusable[focusable.length - 1];
		const active = document.activeElement;

		if (!dialog.contains(active)) {
			event.preventDefault();
			first.focus();
		} else if (event.shiftKey && active === first) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && active === last) {
			event.preventDefault();
			first.focus();
		}
		return;
	}

	if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;

	const active = document.activeElement;

	// Focus is on a menu item: move within its menu
	const currentItem = active?.closest?.('.dropdown-item');
	if (currentItem) {
		const container = currentItem.closest('[data-toggle-target], .dropdown-box') ?? currentItem.parentElement;
		const items = getMenuItems(container);
		if (items.length === 0) return;

		const index = items.indexOf(currentItem);
		let next;
		if (event.key === 'Home') next = items[0];
		else if (event.key === 'End') next = items[items.length - 1];
		else if (event.key === 'ArrowDown') next = items[(index + 1) % items.length];
		else next = items[(index - 1 + items.length) % items.length];

		event.preventDefault();
		next.focus();
		return;
	}

	// Focus is on a trigger whose target is a menu: ArrowDown/ArrowUp opens it
	const trigger = active?.closest?.('.toggle-button[data-target]');
	if (trigger && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
		const targetElements = getTargets(trigger);
		if (!hasMenu(targetElements)) return;

		event.preventDefault();
		const position = event.key === 'ArrowUp' ? 'last' : 'first';
		const isOpen = targetElements.every((element) => !element.classList.contains('hidden'));

		if (isOpen) {
			focusMenuItem(targetElements, position);
		} else {
			toggleTargets(targetElements, trigger, { focusItem: position });
		}
	}
});

// Close an open menu when focus moves out of it (e.g. with Tab)
document.addEventListener('focusin', function (event) {
	const openMenus = Array.from(document.querySelectorAll(OPEN_TOGGLE_SELECTOR))
		.filter((element) => element.querySelector('.dropdown-item'));

	const leftMenus = openMenus.filter((element) => {
		return !element.contains(event.target) && findTrigger(element) !== event.target;
	});

	if (leftMenus.length > 0) {
		closeTargets(leftMenus);
	}
});
