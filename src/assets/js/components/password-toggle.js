/**
 * Password toggle: a Show/Hide button that reveals the password while typing.
 *
 *   <div class="input-group">
 *     <input class="form-control" id="password" type="password">
 *     <button class="input-addon" type="button" data-password-toggle="#password" aria-controls="password">
 *       <span data-password-label>Show</span><span class="sr-only"> password</span>
 *     </button>
 *   </div>
 *
 * The [data-password-label] text (or the whole button) switches between data-show-label ("Show")
 * and data-hide-label ("Hide"), so the visible text and the accessible name always match.
 * Focus stays in the field.
 *
 * Part of the Tailmind UI system.
 * (c) Tailmind — MIT License. See the LICENSE file for details.
 */

document.addEventListener('click', (event) => {
	const button = event.target.closest('[data-password-toggle]');
	if (!button) return;

	const input = document.querySelector(button.dataset.passwordToggle);
	if (!input) return;

	const show = input.type === 'password';
	input.type = show ? 'text' : 'password';

	const label = button.querySelector('[data-password-label]') ?? button;
	label.textContent = show ? (button.dataset.hideLabel || 'Hide') : (button.dataset.showLabel || 'Show');

	// Keep the caret where it was
	const { selectionStart, selectionEnd } = input;
	input.focus();
	try {
		input.setSelectionRange(selectionStart, selectionEnd);
	} catch {
		// Some input types don't support selection; nothing to restore
	}
});
