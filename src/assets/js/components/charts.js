/**
 * Charts: draws Chart.js charts whose colors come from the Tailmind color tokens,
 * and redraws them when the theme switches between light and dark.
 *
 * Chart.js (MIT) is loaded from assets/vendor/chart.js only on pages that have a chart.
 *
 * Markup: a canvas inside a sized .chart box, pointing at a JSON spec by id.
 *
 *   <div class="chart">
 *     <canvas data-chart="chart-revenue" role="img" aria-label="Revenue per month, 2026"></canvas>
 *   </div>
 *   <div data-chart-table="chart-revenue"></div>   (optional: a "View data" table for screen readers)
 *   <script type="application/json" id="chart-revenue">
 *     { "type": "line", "labels": ["Jan", "Feb"], "format": "currency",
 *       "datasets": [{ "label": "2026", "data": [12, 18], "color": "primary", "fill": true }] }
 *   </script>
 *
 * Spec:
 *   type        line | bar | doughnut | sparkline
 *   labels      category labels
 *   datasets    [{ label, data, color, colors, dashed, fill }]
 *               color: a token name — primary, brand, accent, success, warning, danger, info, muted, secondary
 *               colors: one token per data point (doughnut, or a bar per status)
 *   stacked     true to stack bars or areas
 *   horizontal  true for horizontal bars
 *   format      number | currency | percent (axis and tooltip values)
 *   currency    ISO code for format "currency" (default IDR)
 *   locale      number locale (default: the page's lang)
 *
 * Part of the Tailmind UI system.
 * (c) Tailmind — MIT License. See the LICENSE file for details.
 */

import { assetUrl } from '../utils/assets.js';

const CHART_SRC = 'vendor/chart.js/chart.umd.min.js';

// Token names that a dataset color may use, mapped to their CSS custom property
const COLOR_TOKENS = {
	primary: 'primary',
	brand: 'brand',
	accent: 'accent',
	success: 'success',
	warning: 'warning',
	danger: 'danger',
	info: 'info',
	muted: 'text-muted',
	secondary: 'text-secondary',
};

const charts = [];
let loading;

function loadChartJs() {
	if (window.Chart) return Promise.resolve(window.Chart);

	loading ??= new Promise((resolve, reject) => {
		const script = document.createElement('script');
		script.src = assetUrl(CHART_SRC);
		script.onload = () => resolve(window.Chart);
		script.onerror = () => reject(new Error(`Chart.js could not be loaded from ${script.src}`));
		document.head.append(script);
	});
	return loading;
}

// Tokens are oklch(); canvas and Chart.js get plain rgba(), read back from a 1×1 canvas
let probe;

function tokenColor(name) {
	if (!probe) {
		probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
		probe.canvas.width = 1;
		probe.canvas.height = 1;
	}

	const value = getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
	probe.clearRect(0, 0, 1, 1);
	probe.fillStyle = '#000';
	probe.fillStyle = value || '#000';
	probe.fillRect(0, 0, 1, 1);
	const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
	return { r, g, b, a: a / 255 };
}

function rgba(color, alpha = 1) {
	return `rgba(${color.r}, ${color.g}, ${color.b}, ${Number((color.a * alpha).toFixed(3))})`;
}

function readTheme() {
	const cache = new Map();
	const color = (key) => {
		const token = COLOR_TOKENS[key] ?? key;
		if (!cache.has(token)) cache.set(token, tokenColor(token));
		return cache.get(token);
	};

	return {
		color,
		text: rgba(color('text-secondary')),
		textStrong: rgba(color('text-primary')),
		muted: rgba(color('text-muted')),
		grid: rgba(color('border')),
		surface: rgba(color('surface')),
		raised: rgba(color('surface-raised')),
	};
}

function formatter(spec, { compact = false } = {}) {
	const locale = spec.locale || document.documentElement.lang || undefined;
	const options = { maximumFractionDigits: compact ? 1 : 0 };

	if (spec.format === 'currency') {
		Object.assign(options, { style: 'currency', currency: spec.currency || 'IDR', maximumFractionDigits: 0 });
	} else if (spec.format === 'percent') {
		return (value) => `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value)}%`;
	}
	if (compact) options.notation = 'compact';

	const format = new Intl.NumberFormat(locale, options);
	return (value) => format.format(value);
}

function datasetsFor(spec, theme) {
	return spec.datasets.map((set) => {
		const base = theme.color(set.color || 'primary');
		const pointColors = set.colors?.map((key) => theme.color(key));
		const dataset = { label: set.label, data: set.data };

		if (spec.type === 'doughnut') {
			const colors = pointColors ?? spec.labels.map(() => base);
			return {
				...dataset,
				backgroundColor: colors.map((c) => rgba(c)),
				hoverBackgroundColor: colors.map((c) => rgba(c, 0.85)),
				borderColor: theme.surface,
				borderWidth: 2,
				hoverOffset: 4,
			};
		}

		if (spec.type === 'bar') {
			return {
				...dataset,
				backgroundColor: pointColors ? pointColors.map((c) => rgba(c)) : rgba(base),
				hoverBackgroundColor: pointColors ? pointColors.map((c) => rgba(c, 0.8)) : rgba(base, 0.8),
				borderRadius: 4,
				borderSkipped: spec.stacked ? false : 'start',
				maxBarThickness: 36,
			};
		}

		// line and sparkline
		return {
			...dataset,
			borderColor: rgba(base),
			backgroundColor: rgba(base, spec.type === 'sparkline' ? 0.15 : 0.12),
			fill: set.fill || spec.type === 'sparkline' ? (spec.stacked ? 'stack' : 'origin') : false,
			borderWidth: 2,
			borderDash: set.dashed ? [5, 4] : [],
			tension: 0.35,
			pointRadius: 0,
			pointHoverRadius: spec.type === 'sparkline' ? 0 : 4,
			pointBackgroundColor: rgba(base),
			pointBorderColor: theme.surface,
		};
	});
}

function configFor(spec, theme, { animate = true } = {}) {
	const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const full = formatter(spec);
	const short = formatter(spec, { compact: true });
	const type = spec.type === 'sparkline' ? 'line' : spec.type;

	const tooltip = {
		backgroundColor: theme.raised,
		titleColor: theme.textStrong,
		bodyColor: theme.text,
		borderColor: theme.grid,
		borderWidth: 1,
		padding: 10,
		cornerRadius: 8,
		boxPadding: 4,
		usePointStyle: true,
		callbacks: {
			label: (item) => {
				const value = item.raw;
				const label = spec.type === 'doughnut' ? item.label : item.dataset.label;
				return ` ${label}: ${full(value)}`;
			},
		},
	};

	const options = {
		responsive: true,
		maintainAspectRatio: false,
		animation: animate && !reduceMotion ? { duration: 600 } : false,
		plugins: {
			legend: {
				display: spec.type !== 'sparkline' && (spec.type === 'doughnut' || spec.datasets.length > 1),
				position: spec.type === 'doughnut' ? 'bottom' : 'top',
				align: spec.type === 'doughnut' ? 'center' : 'end',
				labels: { color: theme.text, usePointStyle: true, pointStyle: 'circle', boxWidth: 8, boxHeight: 8, padding: 16 },
			},
			tooltip: spec.type === 'sparkline' ? { enabled: false } : tooltip,
		},
	};

	if (spec.type === 'doughnut') {
		options.cutout = '68%';
	} else if (spec.type === 'sparkline') {
		options.scales = { x: { display: false }, y: { display: false, beginAtZero: false } };
		options.elements = { line: { capBezierPoints: true } };
		options.layout = { padding: 2 };
	} else {
		const valueAxis = {
			beginAtZero: true,
			stacked: Boolean(spec.stacked),
			grid: { color: theme.grid },
			border: { display: false },
			ticks: { color: theme.muted, callback: (value) => short(value), maxTicksLimit: 6 },
		};
		const categoryAxis = {
			stacked: Boolean(spec.stacked),
			grid: { display: false },
			border: { color: theme.grid },
			ticks: { color: theme.muted },
		};

		options.interaction = { mode: 'index', intersect: false };
		if (spec.horizontal) {
			options.indexAxis = 'y';
			options.interaction.axis = 'y';
			options.scales = { x: valueAxis, y: categoryAxis };
		} else {
			options.scales = { x: categoryAxis, y: valueAxis };
		}
	}

	return { type, data: { labels: spec.labels, datasets: datasetsFor(spec, theme) }, options };
}

// "View data" table, so the numbers are available without the picture
function renderTable(spec, target) {
	const full = formatter(spec);
	const details = document.createElement('details');
	details.className = 'chart-data';

	const summary = document.createElement('summary');
	summary.textContent = 'View data';

	const wrap = document.createElement('div');
	wrap.className = 'table-wrap table-compact mt-3';

	const table = document.createElement('table');
	const head = table.createTHead().insertRow();
	const corner = document.createElement('th');
	corner.scope = 'col';
	corner.textContent = spec.labelHeading || 'Label';
	head.append(corner);
	spec.datasets.forEach((set) => {
		const th = document.createElement('th');
		th.scope = 'col';
		th.className = 'text-right';
		th.textContent = set.label || 'Value';
		head.append(th);
	});

	const body = table.createTBody();
	spec.labels.forEach((label, i) => {
		const row = body.insertRow();
		const th = document.createElement('th');
		th.scope = 'row';
		th.textContent = label;
		row.append(th);
		spec.datasets.forEach((set) => {
			const cell = row.insertCell();
			cell.className = 'text-right tabular-nums';
			cell.textContent = full(set.data[i]);
		});
	});

	wrap.append(table);
	details.append(summary, wrap);
	target.replaceChildren(details);
}

function draw(entry, theme, options) {
	entry.chart?.destroy();
	entry.chart = new window.Chart(entry.canvas, configFor(entry.spec, theme, options));
}

async function init() {
	const canvases = Array.from(document.querySelectorAll('canvas[data-chart]'));
	if (canvases.length === 0) return;

	const entries = canvases.map((canvas) => {
		const source = document.getElementById(canvas.dataset.chart);
		try {
			return { canvas, spec: JSON.parse(source?.textContent ?? 'null') };
		} catch (error) {
			console.error(`Chart spec #${canvas.dataset.chart} is not valid JSON`, error);
			return { canvas, spec: null };
		}
	}).filter((entry) => entry.spec);

	entries.forEach((entry) => {
		const target = document.querySelector(`[data-chart-table="${CSS.escape(entry.canvas.dataset.chart)}"]`);
		if (target && entry.spec.type !== 'sparkline') renderTable(entry.spec, target);
	});

	try {
		await loadChartJs();
	} catch (error) {
		console.error(error);
		entries.forEach(({ canvas }) => {
			const note = document.createElement('p');
			note.className = 'text-sm text-muted';
			note.textContent = 'The chart could not be loaded.';
			canvas.replaceWith(note);
		});
		return;
	}

	const Chart = window.Chart;
	Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
	Chart.defaults.font.size = 12;

	const theme = readTheme();
	entries.forEach((entry) => {
		draw(entry, theme);
		charts.push(entry);
	});

	// Theme switch (data-theme on <html>): redraw with the new token values, without animation
	new MutationObserver(() => {
		const next = readTheme();
		charts.forEach((entry) => draw(entry, next, { animate: false }));
	}).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}

init();
