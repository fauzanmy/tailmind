/**
 * Dropzone: drag and drop for a file input, with a list of the chosen files.
 * It does not upload anything: the files stay in the <input type="file"> and are sent
 * with the form as usual (e.g. to a CodeIgniter controller that reads $this->request->getFiles()).
 *
 *   <div class="dropzone" data-dropzone data-max-size="5242880">
 *     <svg class="icon">…</svg>
 *     <p class="dropzone-title">Drop files here or click to choose</p>
 *     <input type="file" name="photos[]" multiple accept="image/*" aria-describedby="…">
 *   </div>
 *   <ul class="file-list hidden" data-dropzone-list></ul>
 *
 * - Dragging files over the zone sets data-dragging (styled by media.css); dropping puts them in the input.
 * - [data-dropzone-list] (the next one after the zone, or the one named by data-list="#id") lists each file
 *   with its size; files over data-max-size (bytes) or not matching accept are flagged with text-danger.
 * - Each file has a remove button; the input's files are rebuilt without it.
 *
 * Part of the Tailmind UI system.
 * (c) Tailmind — MIT License. See the LICENSE file for details.
 */

import { iconHref } from '../utils/assets.js';

function icon(name, extra = '') {
	return `<svg class="icon ${extra}" aria-hidden="true" focusable="false"><use href="${iconHref(name)}"></use></svg>`;
}

function formatSize(bytes) {
	const units = ['B', 'KB', 'MB', 'GB'];
	let size = bytes;
	let unit = 0;
	while (size >= 1024 && unit < units.length - 1) {
		size /= 1024;
		unit += 1;
	}
	const digits = unit === 0 || size >= 10 ? 0 : 1;
	return `${new Intl.NumberFormat(document.documentElement.lang || undefined, { maximumFractionDigits: digits }).format(size)} ${units[unit]}`;
}

// Same rules as the accept attribute: ".pdf", "image/*", "application/pdf"
function accepts(input, file) {
	const accept = input.getAttribute('accept');
	if (!accept) return true;

	return accept.split(',').map((rule) => rule.trim().toLowerCase()).filter(Boolean).some((rule) => {
		if (rule.startsWith('.')) return file.name.toLowerCase().endsWith(rule);
		if (rule.endsWith('/*')) return file.type.toLowerCase().startsWith(rule.slice(0, -1));
		return file.type.toLowerCase() === rule;
	});
}

function getList(zone) {
	const selector = zone.dataset.list;
	if (selector) return document.querySelector(selector);

	let next = zone.nextElementSibling;
	while (next && !next.matches('[data-dropzone-list]')) next = next.nextElementSibling;
	return next;
}

function problemFor(zone, input, file) {
	const max = Number(zone.dataset.maxSize || 0);
	if (!accepts(input, file)) return 'This file type is not allowed.';
	if (max && file.size > max) return `Larger than ${formatSize(max)}.`;
	return '';
}

function render(zone) {
	const input = zone.querySelector('input[type="file"]');
	const list = getList(zone);
	if (!input || !list) return;

	const files = Array.from(input.files);
	list.classList.toggle('hidden', files.length === 0);

	list.replaceChildren(...files.map((file, index) => {
		const problem = problemFor(zone, input, file);
		const item = document.createElement('li');
		item.className = 'file-item';

		const kind = file.type.startsWith('image/') ? 'image' : 'file';
		item.innerHTML = `
			<span class="file-icon">${icon(kind)}</span>
			<div class="file-body">
				<p class="file-name"></p>
				<p class="file-meta"></p>
			</div>
			<span class="badge ${problem ? 'badge-danger' : 'badge-neutral'}">${problem ? 'Not allowed' : 'Ready'}</span>
			<button class="btn btn-neutral btn-ghost btn-sm btn-square" type="button" data-dropzone-remove="${index}">${icon('x-lg')}</button>`;

		item.querySelector('.file-name').textContent = file.name;
		const meta = item.querySelector('.file-meta');
		meta.textContent = formatSize(file.size);
		if (problem) {
			meta.classList.add('text-danger');
			meta.textContent += ` · ${problem}`;
		}
		item.querySelector('[data-dropzone-remove]').setAttribute('aria-label', `Remove ${file.name}`);
		return item;
	}));

	// Block sending the form while a file breaks the rules
	const problems = files.filter((file) => problemFor(zone, input, file)).length;
	input.setCustomValidity(problems ? 'Remove the files that are not allowed.' : '');
}

function setFiles(input, files) {
	const transfer = new DataTransfer();
	files.forEach((file) => transfer.items.add(file));
	input.files = transfer.files;
	input.dispatchEvent(new Event('change', { bubbles: true }));
}

document.querySelectorAll('[data-dropzone]').forEach(render);

// Drag over: highlight; count enter/leave so moving over child elements doesn't flicker
const depth = new WeakMap();

document.addEventListener('dragenter', (event) => {
	const zone = event.target.closest?.('[data-dropzone]');
	if (!zone) return;
	depth.set(zone, (depth.get(zone) ?? 0) + 1);
	zone.setAttribute('data-dragging', '');
});

document.addEventListener('dragleave', (event) => {
	const zone = event.target.closest?.('[data-dropzone]');
	if (!zone) return;
	const count = (depth.get(zone) ?? 1) - 1;
	depth.set(zone, count);
	if (count <= 0) zone.removeAttribute('data-dragging');
});

document.addEventListener('dragover', (event) => {
	if (event.target.closest?.('[data-dropzone]')) event.preventDefault();
});

document.addEventListener('drop', (event) => {
	const zone = event.target.closest?.('[data-dropzone]');
	if (!zone) return;
	event.preventDefault();
	depth.set(zone, 0);
	zone.removeAttribute('data-dragging');

	const input = zone.querySelector('input[type="file"]');
	const dropped = Array.from(event.dataTransfer?.files ?? []);
	if (!input || dropped.length === 0) return;

	// Multiple inputs add to the list; single ones keep only the first file
	const files = input.multiple ? [...Array.from(input.files), ...dropped] : dropped.slice(0, 1);
	setFiles(input, files);
});

document.addEventListener('change', (event) => {
	const zone = event.target.closest?.('[data-dropzone]');
	if (zone && event.target.matches('input[type="file"]')) render(zone);
});

document.addEventListener('click', (event) => {
	const button = event.target.closest('[data-dropzone-remove]');
	if (!button) return;

	const list = button.closest('[data-dropzone-list]');
	const zone = Array.from(document.querySelectorAll('[data-dropzone]')).find((item) => getList(item) === list);
	const input = zone?.querySelector('input[type="file"]');
	if (!input) return;

	const index = Number(button.dataset.dropzoneRemove);
	setFiles(input, Array.from(input.files).filter((_, i) => i !== index));
	input.focus();
});
