/**
 * Form validation: shows errors with the form classes and status tokens, on top of the
 * browser's own constraint validation (required, type, pattern, minlength, …).
 *
 * Opt in with data-validate on the <form>. Without JavaScript the browser's own validation still works.
 *
 *   <form data-validate data-show-valid>
 *     <div class="alert alert-danger hidden" data-error-summary tabindex="-1">… <ul data-error-list></ul></div>
 *     <div class="form-group">
 *       <label class="form-label" for="email">Email</label>
 *       <input class="form-control" id="email" name="email" type="email" required
 *              data-msg-required="Enter your email." data-msg-type="Enter a valid email, e.g. name@example.com.">
 *     </div>
 *   </form>
 *
 * When it checks a field:
 * - after the user leaves a field they changed (blur);
 * - while typing in a field that already shows an error, so the error clears as soon as it is fixed;
 * - on submit: every field. If any is invalid, submission stops, [data-error-summary] lists
 *   the errors as links to the fields and gets focus.
 *
 * Messages: data-msg-required, -type, -pattern, -minlength, -maxlength, -min, -max, -match on the field;
 * otherwise the browser's own message is used.
 * data-match="#other-field": the value must equal that field (e.g. confirm password).
 * data-show-valid on the form: valid, filled fields get data-valid="true" (green border).
 * data-demo on the form: a valid submit shows [data-success-summary] instead of sending the form.
 *   With data-success-target="#panel" the form is hidden and that panel is shown instead;
 *   [data-echo="field-name"] elements in the panel get the field's value (e.g. the email it was sent to),
 *   and a [data-success-back] button in it shows the form again.
 *
 * Error element: #<field id>-error (#<name>-error for radio groups). Created after the field when missing;
 * if it holds a [data-error-text] element, only that part's text changes (so an icon can stay).
 * The field's aria-invalid and aria-describedby follow the error.
 *
 * Server-side errors (e.g. from CodeIgniter): render the field with aria-invalid="true" and the
 * form-error element. The script picks them up and clears them once the field is fixed.
 *
 * Part of the Tailmind UI system.
 * (c) Tailmind — MIT License. See the LICENSE file for details.
 */

const MESSAGE_KEYS = [
	['valueMissing', 'msgRequired'],
	['typeMismatch', 'msgType'],
	['patternMismatch', 'msgPattern'],
	['tooShort', 'msgMinlength'],
	['tooLong', 'msgMaxlength'],
	['rangeUnderflow', 'msgMin'],
	['rangeOverflow', 'msgMax'],
	['badInput', 'msgType'],
];

// Fields the user has changed (or that came back from the server with an error)
const dirty = new WeakSet();

function getFields(form) {
	return Array.from(form.elements).filter((field) => {
		return field.matches('input, select, textarea')
			&& !['submit', 'button', 'reset', 'hidden'].includes(field.type)
			&& field.willValidate;
	});
}

function getGroup(field) {
	if (field.type === 'radio' && field.name) {
		return Array.from(field.form.querySelectorAll(`input[type="radio"][name="${CSS.escape(field.name)}"]`));
	}
	return [field];
}

function getErrorId(field) {
	return field.type === 'radio' ? `${field.name}-error` : `${field.id}-error`;
}

// The element that the error message goes after (wrappers keep their layout)
function getAnchor(field) {
	return field.closest('.input-group, .input-icon, .form-check, .form-switch') ?? field;
}

function setDescribedBy(field, id, on) {
	const ids = new Set((field.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean));
	if (on) ids.add(id);
	else ids.delete(id);

	if (ids.size) field.setAttribute('aria-describedby', Array.from(ids).join(' '));
	else field.removeAttribute('aria-describedby');
}

// data-match: compare with another field
function checkMatch(field) {
	const selector = field.dataset.match;
	if (!selector) return;

	const other = field.form.querySelector(selector);
	const mismatch = other && field.value !== '' && field.value !== other.value;
	field.setCustomValidity(mismatch ? (field.dataset.msgMatch ?? 'The values do not match.') : '');
}

function getMessage(field) {
	if (field.validity.customError) return field.validationMessage;

	for (const [flag, key] of MESSAGE_KEYS) {
		if (field.validity[flag] && field.dataset[key]) return field.dataset[key];
	}
	return field.validationMessage;
}

function showError(field, message) {
	const id = getErrorId(field);
	let error = document.getElementById(id);

	if (!error) {
		error = document.createElement('p');
		error.className = 'form-error';
		error.id = id;
		getAnchor(getGroup(field).at(-1)).after(error);
	}

	const text = error.querySelector('[data-error-text]') ?? error;
	text.textContent = message;
	error.classList.remove('hidden');

	getGroup(field).forEach((item) => {
		item.setAttribute('aria-invalid', 'true');
		item.removeAttribute('data-valid');
		setDescribedBy(item, id, true);
	});
}

function clearError(field) {
	const id = getErrorId(field);
	document.getElementById(id)?.classList.add('hidden');

	getGroup(field).forEach((item) => {
		item.removeAttribute('aria-invalid');
		setDescribedBy(item, id, false);
	});
}

function setValid(field, valid) {
	const showValid = field.form.hasAttribute('data-show-valid')
		&& valid
		&& field.value !== ''
		&& field.classList.contains('form-control');

	field.toggleAttribute('data-valid', showValid);
	if (showValid) field.setAttribute('data-valid', 'true');

	const success = document.getElementById(`${field.id}-success`);
	if (success) {
		success.classList.toggle('hidden', !showValid);
		setDescribedBy(field, success.id, showValid);
	}
}

// Check one field and update its state; returns true when valid
function validateField(field) {
	checkMatch(field);
	const valid = field.checkValidity();

	if (valid) clearError(field);
	else showError(field, getMessage(field));

	setValid(field, valid);
	return valid;
}

function labelFor(field) {
	if (field.type === 'radio') {
		return field.closest('fieldset')?.querySelector('legend')?.textContent.trim() ?? field.name;
	}
	const label = field.id ? field.form.querySelector(`label[for="${CSS.escape(field.id)}"]`) : null;
	if (!label) return field.name;

	const copy = label.cloneNode(true);
	copy.querySelectorAll('.form-optional').forEach((node) => node.remove());
	return copy.textContent.trim();
}

function showSummary(form, invalidFields) {
	form.querySelector('[data-success-summary]')?.classList.add('hidden');

	const summary = form.querySelector('[data-error-summary]');
	if (!summary) {
		invalidFields[0]?.focus();
		return;
	}

	const list = summary.querySelector('[data-error-list]');
	if (list) {
		list.replaceChildren(...invalidFields.map((field) => {
			const item = document.createElement('li');
			const link = document.createElement('a');
			link.href = `#${field.id}`;
			link.dataset.focusField = field.id;
			link.textContent = `${labelFor(field)}: ${getMessage(field)}`;
			item.append(link);
			return item;
		}));
	}

	const count = summary.querySelector('[data-error-count]');
	if (count) count.textContent = String(invalidFields.length);

	summary.classList.remove('hidden');
	summary.focus();
}

function resetForm(form) {
	getFields(form).forEach((field) => {
		dirty.delete(field);
		field.setCustomValidity('');
		clearError(field);
		field.removeAttribute('data-valid');
		const success = document.getElementById(`${field.id}-success`);
		success?.classList.add('hidden');
		if (success) setDescribedBy(field, success.id, false);
	});
	form.querySelector('[data-error-summary]')?.classList.add('hidden');
	form.querySelector('[data-success-summary]')?.classList.add('hidden');
}

// Set up every form that opts in
document.querySelectorAll('form[data-validate]').forEach((form) => {
	form.noValidate = true;

	// Errors rendered by the server count as already checked
	getFields(form).forEach((field) => {
		if (field.getAttribute('aria-invalid') === 'true') dirty.add(field);
	});
});

document.addEventListener('input', (event) => {
	const field = event.target;
	const form = field.form;
	if (!form?.hasAttribute('data-validate')) return;

	dirty.add(field);
	getGroup(field).forEach((item) => dirty.add(item));

	// Already showing an error (or already marked valid): re-check while typing
	if (field.getAttribute('aria-invalid') === 'true' || field.hasAttribute('data-valid')) {
		validateField(field);
	}

	// A field that others must match changed: re-check those that were already checked
	form.querySelectorAll('[data-match]').forEach((other) => {
		if (other !== field && form.querySelector(other.dataset.match) === field && dirty.has(other)) {
			validateField(other);
		}
	});
});

document.addEventListener('change', (event) => {
	const field = event.target;
	if (!field.form?.hasAttribute('data-validate')) return;

	// Checkboxes, radios and selects: check as soon as they change
	if (field.matches('select, input[type="checkbox"], input[type="radio"]')) {
		dirty.add(field);
		validateField(field);
	}
});

document.addEventListener('focusout', (event) => {
	const field = event.target;
	if (!field.form?.hasAttribute('data-validate') || !dirty.has(field)) return;
	if (!field.matches('input, select, textarea')) return;

	validateField(field);
});

document.addEventListener('submit', (event) => {
	const form = event.target;
	if (!form.hasAttribute('data-validate')) return;

	const checked = new Set();
	const invalid = [];

	getFields(form).forEach((field) => {
		const key = field.type === 'radio' ? `radio:${field.name}` : field;
		if (checked.has(key)) return;
		checked.add(key);

		dirty.add(field);
		if (!validateField(field)) invalid.push(field);
	});

	if (invalid.length > 0) {
		event.preventDefault();
		showSummary(form, invalid);
		return;
	}

	form.querySelector('[data-error-summary]')?.classList.add('hidden');

	if (form.hasAttribute('data-demo')) {
		event.preventDefault();

		const panel = form.dataset.successTarget ? document.querySelector(form.dataset.successTarget) : null;
		if (panel) {
			panel.querySelectorAll('[data-echo]').forEach((node) => {
				node.textContent = form.elements.namedItem(node.dataset.echo)?.value ?? '';
			});
			form.classList.add('hidden');
			panel.classList.remove('hidden');
			if (!panel.hasAttribute('tabindex')) panel.tabIndex = -1;
			panel.focus();
			return;
		}

		const success = form.querySelector('[data-success-summary]');
		success?.classList.remove('hidden');
		success?.focus();
	}
});

// Back from a success panel to its form
document.addEventListener('click', (event) => {
	const back = event.target.closest('[data-success-back]');
	if (!back) return;

	const form = Array.from(document.querySelectorAll('form[data-success-target]'))
		.find((item) => document.querySelector(item.dataset.successTarget)?.contains(back));
	const panel = form && document.querySelector(form.dataset.successTarget);
	if (!form || !panel) return;

	panel.classList.add('hidden');
	form.classList.remove('hidden');
	getFields(form)[0]?.focus();
});

document.addEventListener('reset', (event) => {
	const form = event.target;
	if (form.hasAttribute('data-validate')) resetForm(form);
});

// Links in the error summary: focus the field without changing the URL
document.addEventListener('click', (event) => {
	const link = event.target.closest('a[data-focus-field]');
	if (!link) return;

	const field = document.getElementById(link.dataset.focusField);
	if (!field) return;

	event.preventDefault();
	field.focus();
	field.scrollIntoView({ block: 'center', behavior: 'smooth' });
});
