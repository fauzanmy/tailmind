import { domReady } from './utils/dom-ready.js';

domReady(async () => {
	await Promise.all([
		import('./features/theme-toggles.js'),
		import('./features/sidebar-toggle.js'),
		import('./components/toggle.js'),
		import('./components/alert-dismiss.js'),
		import('./components/tabs.js'),
		import('./components/form-validation.js'),
		import('./components/data-table.js'),
		import('./components/table-select.js'),
		import('./components/charts.js'),
		import('./components/dropzone.js'),
		import('./components/password-toggle.js'),
		import('./components/password-strength.js'),
		import('./components/form-helpers.js'),
		import('./components/notifications.js'),
	]);
});
