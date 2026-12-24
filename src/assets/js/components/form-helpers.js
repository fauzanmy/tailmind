/**
 * Form helpers: small behaviours for editor-style forms (posts, products, pages).
 *
 * Character count
 *   <textarea id="excerpt" maxlength="160"></textarea>
 *   <p class="form-hint" data-char-count="#excerpt"></p>          → "42 / 160"
 *   Turns text-warning near the limit (90%) and text-danger at it.
 *
 * Slug from a title
 *   <input id="title"> <input id="slug" data-slug-from="#title">
 *   Fills the slug while you type the title, until you edit the slug yourself.
 *
 * Mirror a field (e.g. a search result preview)
 *   <p data-mirror="#seo-title" data-mirror-fallback="#title" data-mirror-empty="Post title"></p>
 *   Shows the field's value, else the fallback field's value, else the empty text.
 *
 * Markdown formatting buttons
 *   <button type="button" data-format="bold" data-format-target="#content">B</button>
 *   Formats: bold, italic, heading, link, list, quote, code. Wraps the selection, or inserts a sample.
 *
 * Part of the Tailmind UI system.
 * (c) Tailmind — MIT License. See the LICENSE file for details.
 */

// "Kopi & Teh: Panduan!" → "kopi-teh-panduan"
export function slugify(text) {
	return text
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 80);
}

/* Character count */

function updateCount(counter) {
	const field = document.querySelector(counter.dataset.charCount);
	if (!field) return;

	const max = Number(field.getAttribute('maxlength')) || 0;
	const length = field.value.length;
	counter.textContent = max ? `${length} / ${max}` : String(length);
	counter.classList.toggle('text-warning', max > 0 && length >= max * 0.9 && length < max);
	counter.classList.toggle('text-danger', max > 0 && length >= max);
}

/* Mirror */

function updateMirror(target) {
	const field = document.querySelector(target.dataset.mirror);
	const fallback = target.dataset.mirrorFallback ? document.querySelector(target.dataset.mirrorFallback) : null;
	target.textContent = field?.value.trim() || fallback?.value.trim() || target.dataset.mirrorEmpty || '';
}

function refreshFor(field) {
	if (!field.id) return;
	const ref = `#${CSS.escape(field.id)}`;

	document.querySelectorAll(`[data-char-count="${ref}"]`).forEach(updateCount);
	document.querySelectorAll(`[data-mirror="${ref}"], [data-mirror-fallback="${ref}"]`).forEach(updateMirror);
}

/* Markdown formatting */

const FORMATS = {
	bold:    { before: '**', after: '**', sample: 'bold text' },
	italic:  { before: '_', after: '_', sample: 'italic text' },
	code:    { before: '`', after: '`', sample: 'code' },
	link:    { before: '[', after: '](https://)', sample: 'link text' },
	heading: { line: '## ', sample: 'Heading' },
	list:    { line: '- ', sample: 'List item' },
	quote:   { line: '> ', sample: 'Quote' },
};

function applyFormat(field, name) {
	const format = FORMATS[name];
	if (!format) return;

	const { selectionStart: start, selectionEnd: end, value } = field;
	const selected = value.slice(start, end) || format.sample;
	let insert;
	let selectFrom;

	if (format.line) {
		// Line formats: prefix every selected line, starting on a new line if needed
		const atLineStart = start === 0 || value[start - 1] === '\n';
		const lines = selected.split('\n').map((line) => format.line + line).join('\n');
		insert = (atLineStart ? '' : '\n') + lines;
		selectFrom = start + (atLineStart ? 0 : 1) + format.line.length;
	} else {
		insert = format.before + selected + format.after;
		selectFrom = start + format.before.length;
	}

	field.focus();
	field.setRangeText(insert, start, end, 'end');
	// Select the text inside the markup so it can be typed over
	field.setSelectionRange(selectFrom, selectFrom + selected.length);
	field.dispatchEvent(new Event('input', { bubbles: true }));
}

/* Wiring */

document.querySelectorAll('[data-char-count]').forEach(updateCount);
document.querySelectorAll('[data-mirror]').forEach(updateMirror);

document.addEventListener('input', (event) => {
	const field = event.target;
	if (!field.matches?.('input, textarea, select')) return;

	// The slug field was edited by hand: stop following the title
	if (field.matches('[data-slug-from]') && event.isTrusted) {
		field.dataset.slugTouched = field.value !== '' ? 'true' : '';
	}

	// A title changed: update the slugs that follow it
	if (field.id) {
		document.querySelectorAll(`[data-slug-from="#${CSS.escape(field.id)}"]`).forEach((slug) => {
			if (slug.dataset.slugTouched === 'true') return;
			slug.value = slugify(field.value);
			refreshFor(slug);
		});
	}

	refreshFor(field);
});

document.addEventListener('click', (event) => {
	const button = event.target.closest('[data-format]');
	if (!button) return;

	const field = document.querySelector(button.dataset.formatTarget);
	if (field) applyFormat(field, button.dataset.format);
});

// After a form reset, the fields go back to their defaults: update counts and previews
document.addEventListener('reset', (event) => {
	setTimeout(() => {
		event.target.querySelectorAll('[data-slug-from]').forEach((slug) => { slug.dataset.slugTouched = ''; });
		document.querySelectorAll('[data-char-count]').forEach(updateCount);
		document.querySelectorAll('[data-mirror]').forEach(updateMirror);
	});
});
