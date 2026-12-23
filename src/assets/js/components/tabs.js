/**
 * Tabs: switches tab panels, following the WAI-ARIA tabs pattern.
 *
 * - Click a tab to show its panel (the tab's aria-controls names the panel).
 * - Keyboard: ArrowLeft/ArrowRight (also ArrowUp/ArrowDown when the list has aria-orientation="vertical")
 *   move to the previous/next tab and show it; Home/End go to the first/last tab.
 * - Only the active tab is in the Tab order (roving tabindex); Tab from it moves into the panel.
 * - Disabled tabs (disabled or aria-disabled="true") are skipped.
 * - Panels are hidden with Tailwind's `hidden` class; the active tab has aria-selected="true".
 *
 * Markup: see assets/css/components/tabs.css.
 *
 * Part of the Tailmind UI system.
 * (c) Tailmind — MIT License. See the LICENSE file for details.
 */

function getTabs(tablist) {
	return Array.from(tablist.querySelectorAll('[role="tab"]'))
		.filter((tab) => tab.closest('[role="tablist"]') === tablist);
}

function isDisabled(tab) {
	return tab.disabled || tab.getAttribute('aria-disabled') === 'true';
}

function selectTab(tab, { focus = false } = {}) {
	const tablist = tab.closest('[role="tablist"]');
	if (!tablist || isDisabled(tab)) return;

	getTabs(tablist).forEach((item) => {
		const selected = item === tab;
		item.setAttribute('aria-selected', String(selected));
		item.tabIndex = selected ? 0 : -1;

		const panel = document.getElementById(item.getAttribute('aria-controls'));
		panel?.classList.toggle('hidden', !selected);
	});

	if (focus) tab.focus();
}

// Set up tabindex and panel visibility from the markup's aria-selected
function initTablist(tablist) {
	const tabs = getTabs(tablist);
	const active = tabs.find((tab) => tab.getAttribute('aria-selected') === 'true' && !isDisabled(tab))
		?? tabs.find((tab) => !isDisabled(tab));

	tabs.forEach((tab) => {
		const panel = document.getElementById(tab.getAttribute('aria-controls'));
		if (panel && !panel.hasAttribute('tabindex')) {
			panel.tabIndex = 0;
		}
	});

	if (active) selectTab(active);
}

document.querySelectorAll('[role="tablist"]').forEach(initTablist);

document.addEventListener('click', (event) => {
	const tab = event.target.closest('[role="tab"]');
	if (tab) selectTab(tab);
});

document.addEventListener('keydown', (event) => {
	const tab = event.target.closest?.('[role="tab"]');
	if (!tab) return;

	const tablist = tab.closest('[role="tablist"]');
	// Vertical lists sit in a row on small screens, so they accept both arrow directions
	const vertical = tablist.getAttribute('aria-orientation') === 'vertical';
	const prevKeys = vertical ? ['ArrowUp', 'ArrowLeft'] : ['ArrowLeft'];
	const nextKeys = vertical ? ['ArrowDown', 'ArrowRight'] : ['ArrowRight'];

	if (![...prevKeys, ...nextKeys, 'Home', 'End'].includes(event.key)) return;

	const tabs = getTabs(tablist).filter((item) => !isDisabled(item));
	if (tabs.length === 0) return;

	const index = tabs.indexOf(tab);
	let next;
	if (event.key === 'Home') next = tabs[0];
	else if (event.key === 'End') next = tabs[tabs.length - 1];
	else if (nextKeys.includes(event.key)) next = tabs[(index + 1) % tabs.length];
	else next = tabs[(index - 1 + tabs.length) % tabs.length];

	event.preventDefault();
	selectTab(next, { focus: true });
});
