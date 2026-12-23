/**
 * Password strength: a meter under a new-password field, colored with the status tokens.
 *
 *   <input class="form-control" id="password" type="password" aria-describedby="password-strength">
 *   <div data-password-strength="#password" id="password-strength">
 *     <div class="progress progress-sm"><div class="progress-bar" style="width: 0%"></div></div>
 *     <p class="form-hint" data-strength-text aria-live="polite">Use at least 8 characters.</p>
 *   </div>
 *
 * Score (0–4): length of 8+ and 12+, upper and lower case, a number, a symbol.
 * Levels: too short (danger), weak (danger), fair (warning), good (info), strong (success).
 * The meter only advises; the field's own rules (required, minlength) decide if the form can be sent.
 *
 * Part of the Tailmind UI system.
 * (c) Tailmind — MIT License. See the LICENSE file for details.
 */

const LEVELS = [
	{ color: 'danger',  width: 15,  text: 'Too short. Use at least 8 characters.' },
	{ color: 'danger',  width: 25,  text: 'Weak. Add numbers, symbols or more characters.' },
	{ color: 'warning', width: 50,  text: 'Fair. A few more characters make it stronger.' },
	{ color: 'info',    width: 75,  text: 'Good.' },
	{ color: 'success', width: 100, text: 'Strong password.' },
];

const COLOR_CLASSES = ['progress-danger', 'progress-warning', 'progress-info', 'progress-success'];

function score(value) {
	if (value.length < 8) return 0;

	let points = 1;
	if (value.length >= 12) points += 1;
	if (/[a-z]/.test(value) && /[A-Z]/.test(value)) points += 1;
	if (/\d/.test(value)) points += 1;
	if (/[^A-Za-z0-9]/.test(value)) points += 1;

	return Math.min(4, points);
}

function update(meter) {
	const input = document.querySelector(meter.dataset.passwordStrength);
	if (!input) return;

	const progress = meter.querySelector('.progress');
	const bar = meter.querySelector('.progress-bar');
	const text = meter.querySelector('[data-strength-text]');

	if (input.value === '') {
		progress?.classList.remove(...COLOR_CLASSES);
		if (bar) bar.style.width = '0%';
		if (text) text.textContent = meter.dataset.emptyText || 'Use at least 8 characters.';
		return;
	}

	const level = LEVELS[score(input.value)];
	progress?.classList.remove(...COLOR_CLASSES);
	progress?.classList.add(`progress-${level.color}`);
	if (bar) bar.style.width = `${level.width}%`;
	if (text) text.textContent = level.text;
}

document.querySelectorAll('[data-password-strength]').forEach((meter) => {
	if (!meter.dataset.emptyText) {
		meter.dataset.emptyText = meter.querySelector('[data-strength-text]')?.textContent.trim() ?? '';
	}
	update(meter);
});

document.addEventListener('input', (event) => {
	const input = event.target;
	if (!input.id) return;

	document.querySelectorAll(`[data-password-strength="#${CSS.escape(input.id)}"]`).forEach(update);
});
