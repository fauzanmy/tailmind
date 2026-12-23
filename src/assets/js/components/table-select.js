/**
 * Table select: row checkboxes that select table rows, with a "select all" checkbox.
 *
 * Put data-select on an element that holds the table (and, optionally, a toolbar):
 *
 *   <div data-select>
 *     <div data-select-bar class="hidden"><span data-select-count>0</span> selected …</div>
 *     <div class="table-wrap">
 *       <table>
 *         <thead><tr><th><input type="checkbox" data-select-all aria-label="Select all"></th>…</tr></thead>
 *         <tbody><tr><td><input type="checkbox" data-select-row aria-label="Select order #1042"></td>…</tr></tbody>
 *       </table>
 *     </div>
 *   </div>
 *
 * - A checked row checkbox sets aria-selected="true" on its <tr> (styled by table.css).
 * - The data-select-all checkbox checks or clears every enabled, shown row; it shows the
 *   indeterminate (–) state when only some rows are selected. Rows hidden by data-table.js
 *   (filtered out or on another page) keep their selection but are not touched by it.
 * - Shift+click a row checkbox to select or clear every row between it and the last one clicked.
 * - [data-select-count] shows how many rows are selected; [data-select-bar] is shown only while
 *   at least one row is selected (Tailwind's hidden class); [data-select-clear] clears the selection.
 * - After each change the container fires a "table:selectionchange" event with
 *   event.detail.rows (the selected <tr> elements).
 *
 * Part of the Tailmind UI system.
 * (c) Tailmind — MIT License. See the LICENSE file for details.
 */

// Last row checkbox clicked in each container, for Shift+click ranges
const lastClicked = new WeakMap();

function getRowBoxes(container) {
	return Array.from(container.querySelectorAll('input[type="checkbox"][data-select-row]'));
}

// Rows that can be selected: enabled and currently shown (data-table.js hides filtered-out rows)
function enabled(boxes) {
	return boxes.filter((box) => {
		const row = box.closest('tr');
		return !box.disabled && !row?.hidden && !row?.classList.contains('hidden');
	});
}

// Bring rows, the select-all box, the counter and the bar in line with the row checkboxes
function sync(container) {
	const boxes = getRowBoxes(container);
	const selectable = enabled(boxes);
	const selectedRows = [];

	boxes.forEach((box) => {
		const row = box.closest('tr');
		if (!row) return;

		if (box.checked) {
			row.setAttribute('aria-selected', 'true');
			selectedRows.push(row);
		} else {
			row.removeAttribute('aria-selected');
		}
	});

	const checkedCount = selectable.filter((box) => box.checked).length;

	container.querySelectorAll('input[type="checkbox"][data-select-all]').forEach((all) => {
		all.checked = selectable.length > 0 && checkedCount === selectable.length;
		all.indeterminate = checkedCount > 0 && checkedCount < selectable.length;
	});

	container.querySelectorAll('[data-select-count]').forEach((count) => {
		count.textContent = String(selectedRows.length);
	});

	container.querySelectorAll('[data-select-bar]').forEach((bar) => {
		bar.classList.toggle('hidden', selectedRows.length === 0);
	});

	container.dispatchEvent(new CustomEvent('table:selectionchange', {
		bubbles: true,
		detail: { rows: selectedRows },
	}));
}

function setAll(container, checked) {
	enabled(getRowBoxes(container)).forEach((box) => {
		box.checked = checked;
	});
	sync(container);
}

document.querySelectorAll('[data-select]').forEach(sync);

// Shift+click: apply the clicked box's new state to the whole range since the last click
document.addEventListener('click', (event) => {
	const box = event.target.closest('input[type="checkbox"][data-select-row]');
	const container = box?.closest('[data-select]');
	if (!container) return;

	const previous = lastClicked.get(container);
	if (event.shiftKey && previous && previous !== box) {
		const boxes = getRowBoxes(container);
		const [from, to] = [boxes.indexOf(previous), boxes.indexOf(box)].sort((a, b) => a - b);
		if (from >= 0) {
			enabled(boxes.slice(from, to + 1)).forEach((item) => {
				item.checked = box.checked;
			});
		}
	}

	lastClicked.set(container, box);
});

document.addEventListener('change', (event) => {
	const target = event.target;
	const container = target.closest?.('[data-select]');
	if (!container) return;

	if (target.matches('input[type="checkbox"][data-select-all]')) {
		setAll(container, target.checked);
	} else if (target.matches('input[type="checkbox"][data-select-row]')) {
		sync(container);
	}
});

document.addEventListener('click', (event) => {
	const clear = event.target.closest('[data-select-clear]');
	const container = clear?.closest('[data-select]');
	if (!container) return;

	setAll(container, false);
	container.querySelector('input[type="checkbox"][data-select-all]')?.focus();
});

// data-table.js re-filtered or re-paged: update the select-all state for the rows now shown
document.addEventListener('table:rowschange', (event) => {
	const container = event.target.closest?.('[data-select]');
	if (container) sync(container);
});
