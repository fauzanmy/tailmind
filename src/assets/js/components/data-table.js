/**
 * Data table: search, filters, sortable columns and pagination for a table rendered in the page.
 * Meant for lists up to a few hundred rows; for larger data, page on the server (e.g. CodeIgniter's
 * pager) and keep the same markup and classes.
 *
 * Put data-table on a container that holds a table and any of these controls:
 *   [data-table-search]          text input: shows rows whose text contains every word typed
 *   [data-table-filter="key"]    select: shows rows whose data-key attribute equals the value ('' = all)
 *   [data-table-page-size]       select: rows per page (or data-page-size on the container; default 10)
 *   [data-table-info]            gets "Showing 1–10 of 42"
 *   [data-table-pages]           gets the page buttons (styled by pagination.css)
 *   [data-table-reset]           button: clears search, filters and sorting
 *   tr[data-table-empty]         row shown when nothing matches
 *
 * Sorting: a <button class="sort-button" data-sort="text|number|date"> in a <th>. A cell sorts by its
 * data-value attribute if present (use it for numbers like "1.250.000" and for dates), else its text.
 * The <th> gets aria-sort="ascending" or "descending".
 *
 * Works with table-select.js: put data-select on the same container; "select all" then
 * only touches the rows that are shown.
 *
 * Part of the Tailmind UI system.
 * (c) Tailmind — MIT License. See the LICENSE file for details.
 */

const states = new WeakMap();
const collator = new Intl.Collator(document.documentElement.lang || undefined, { numeric: true, sensitivity: 'base' });

function cellValue(row, index, type) {
	const cell = row.cells[index];
	if (!cell) return '';
	const raw = cell.dataset.value ?? cell.textContent.trim();

	if (type === 'number') {
		const number = Number.parseFloat(raw);
		return Number.isNaN(number) ? Number.NEGATIVE_INFINITY : number;
	}
	return raw;
}

function compare(a, b, type) {
	if (type === 'number') return a - b;
	if (type === 'date') return a < b ? -1 : a > b ? 1 : 0;
	return collator.compare(a, b);
}

function matches(row, state) {
	if (state.terms.length) {
		const text = row.textContent.toLowerCase();
		if (!state.terms.every((term) => text.includes(term))) return false;
	}

	for (const [key, value] of Object.entries(state.filters)) {
		if (value !== '' && row.dataset[key] !== value) return false;
	}
	return true;
}

// Page numbers to show: 1 … 4 5 6 … 12
function pageList(current, total) {
	const pages = new Set([1, total, current - 1, current, current + 1]);
	const sorted = Array.from(pages).filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);

	const list = [];
	sorted.forEach((page, i) => {
		if (i > 0 && page - sorted[i - 1] > 1) list.push('gap');
		list.push(page);
	});
	return list;
}

function pageButton(label, page, { current = false, disabled = false, ariaLabel, kind } = {}) {
	const button = document.createElement('button');
	button.type = 'button';
	button.className = 'page-link';
	button.dataset.page = String(page);
	button.innerHTML = label;
	if (ariaLabel) button.setAttribute('aria-label', ariaLabel);
	if (kind) button.dataset.kind = kind;
	if (current) button.setAttribute('aria-current', 'page');
	if (disabled) button.disabled = true;
	return button;
}

const PREV_ICON = '<svg class="icon rotate-180" aria-hidden="true" focusable="false"><use href="/assets/icons/icons.svg#chevron-right"></use></svg>';
const NEXT_ICON = '<svg class="icon" aria-hidden="true" focusable="false"><use href="/assets/icons/icons.svg#chevron-right"></use></svg>';

function renderPages(container, state, totalPages) {
	const nav = container.querySelector('[data-table-pages]');
	if (!nav) return;

	const buttons = [pageButton(PREV_ICON, state.page - 1, { disabled: state.page <= 1, ariaLabel: 'Previous page', kind: 'prev' })];

	pageList(state.page, totalPages).forEach((page) => {
		if (page === 'gap') {
			const gap = document.createElement('span');
			gap.className = 'page-gap';
			gap.textContent = '…';
			gap.setAttribute('aria-hidden', 'true');
			buttons.push(gap);
		} else {
			buttons.push(pageButton(String(page), page, { current: page === state.page, ariaLabel: `Page ${page}` }));
		}
	});

	buttons.push(pageButton(NEXT_ICON, state.page + 1, { disabled: state.page >= totalPages, ariaLabel: 'Next page', kind: 'next' }));
	nav.replaceChildren(...buttons);
	nav.classList.toggle('hidden', totalPages <= 1);
}

function render(container) {
	const state = states.get(container);
	const { tbody, rows, empty } = state;

	let shown = rows.filter((row) => matches(row, state));

	if (state.sort) {
		const { index, type, direction } = state.sort;
		const factor = direction === 'ascending' ? 1 : -1;
		shown = shown
			.map((row, order) => ({ row, order, value: cellValue(row, index, type) }))
			.sort((a, b) => compare(a.value, b.value, type) * factor || a.order - b.order)
			.map((item) => item.row);
	} else {
		shown.sort((a, b) => rows.indexOf(a) - rows.indexOf(b));
	}

	const totalPages = Math.max(1, Math.ceil(shown.length / state.pageSize));
	state.page = Math.min(Math.max(1, state.page), totalPages);

	const start = (state.page - 1) * state.pageSize;
	const pageRows = new Set(shown.slice(start, start + state.pageSize));

	// Put rows in display order; rows not on this page are hidden
	const hidden = rows.filter((row) => !pageRows.has(row));
	[...shown, ...hidden].forEach((row) => {
		row.classList.toggle('hidden', !pageRows.has(row));
		tbody.append(row);
	});
	if (empty) {
		empty.classList.toggle('hidden', shown.length > 0);
		tbody.append(empty);
	}

	const info = container.querySelector('[data-table-info]');
	if (info) {
		const from = shown.length ? start + 1 : 0;
		const to = Math.min(start + state.pageSize, shown.length);
		const filtered = shown.length !== rows.length ? ` (filtered from ${rows.length})` : '';
		info.textContent = `Showing ${from}–${to} of ${shown.length}${filtered}`;
	}

	renderPages(container, state, totalPages);

	container.dispatchEvent(new CustomEvent('table:rowschange', {
		bubbles: true,
		detail: { rows: shown, pageRows: Array.from(pageRows) },
	}));
}

function readControls(container) {
	const state = states.get(container);
	const search = container.querySelector('[data-table-search]');
	state.terms = (search?.value ?? '').toLowerCase().split(/\s+/).filter(Boolean);

	state.filters = {};
	container.querySelectorAll('[data-table-filter]').forEach((select) => {
		state.filters[select.dataset.tableFilter] = select.value;
	});

	const size = container.querySelector('[data-table-page-size]');
	state.pageSize = Number(size?.value || container.dataset.pageSize || 10) || 10;
}

function setSort(container, header, direction) {
	const state = states.get(container);
	const button = header.querySelector('[data-sort]');

	header.closest('tr').querySelectorAll('th').forEach((th) => {
		if (th.querySelector('[data-sort]')) th.setAttribute('aria-sort', th === header ? direction : 'none');
	});

	state.sort = direction === 'none' ? null : { index: header.cellIndex, type: button.dataset.sort || 'text', direction };
}

function init(container) {
	const tbody = container.querySelector('tbody');
	if (!tbody) return;

	const empty = tbody.querySelector('[data-table-empty]');
	const rows = Array.from(tbody.rows).filter((row) => row !== empty);

	states.set(container, { tbody, rows, empty, page: 1, pageSize: 10, terms: [], filters: {}, sort: null });

	// Sortable headers start unsorted unless the markup says otherwise
	container.querySelectorAll('th').forEach((th) => {
		if (!th.querySelector('[data-sort]')) return;
		const preset = th.getAttribute('aria-sort');
		if (preset === 'ascending' || preset === 'descending') setSort(container, th, preset);
		else th.setAttribute('aria-sort', 'none');
	});

	readControls(container);
	render(container);
}

document.querySelectorAll('[data-table]').forEach(init);

let searchTimer;
document.addEventListener('input', (event) => {
	const search = event.target.closest?.('[data-table-search]');
	const container = search?.closest('[data-table]');
	if (!container || !states.has(container)) return;

	clearTimeout(searchTimer);
	searchTimer = setTimeout(() => {
		readControls(container);
		states.get(container).page = 1;
		render(container);
	}, 150);
});

document.addEventListener('change', (event) => {
	const control = event.target.closest?.('[data-table-filter], [data-table-page-size]');
	const container = control?.closest('[data-table]');
	if (!container || !states.has(container)) return;

	readControls(container);
	states.get(container).page = 1;
	render(container);
});

document.addEventListener('click', (event) => {
	const container = event.target.closest('[data-table]');
	if (!container || !states.has(container)) return;
	const state = states.get(container);

	// Sort: none → ascending → descending → ascending …
	const sortButton = event.target.closest('[data-sort]');
	if (sortButton) {
		const header = sortButton.closest('th');
		const next = header.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
		setSort(container, header, next);
		state.page = 1;
		render(container);
		return;
	}

	// Page buttons: keep focus on the pagination after it is redrawn
	const pageLink = event.target.closest('.page-link[data-page]');
	if (pageLink && !pageLink.disabled) {
		const kind = pageLink.dataset.kind;
		state.page = Number(pageLink.dataset.page);
		render(container);

		// Previous/Next keep focus if still usable; otherwise focus moves to the current page
		const nav = container.querySelector('[data-table-pages]');
		const target = (kind && nav?.querySelector(`[data-kind="${kind}"]:not(:disabled)`))
			|| nav?.querySelector('[aria-current="page"]');
		target?.focus();
		return;
	}

	// Reset: clear search, filters and sorting
	if (event.target.closest('[data-table-reset]')) {
		container.querySelectorAll('[data-table-search]').forEach((input) => { input.value = ''; });
		container.querySelectorAll('[data-table-filter]').forEach((select) => { select.value = ''; });
		container.querySelectorAll('th[aria-sort]').forEach((th) => th.setAttribute('aria-sort', 'none'));
		state.sort = null;
		state.page = 1;
		readControls(container);
		render(container);
	}
});
