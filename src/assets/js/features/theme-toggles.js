/**
 * Dark mode toggle — mendeteksi preferensi tema dari localStorage atau
 * OS (prefers-color-scheme), lalu sync icon sun/moon dan atribut
 * data-theme di <html> saat tombol .theme-toggle diklik.
 *
 * Self-executing saat modul ini di-import (lazy-load via dynamic import).
 * Pastikan inline script anti-flash di <head> sudah set data-theme lebih
 * dulu sebelum bundle ini dimuat.
 *
 * Icon: moon in light mode (switch to dark), sun in dark mode (switch to light).
 * Works with an inline sprite (#sun) or an external one (/assets/icons/icons.svg#sun):
 * only the #fragment of the <use> href is swapped. aria-pressed is true in dark mode.
 *
 * Usage:
 *   domReady(async () => {
 *     await import('./features/theme-toggles.js');
 *   });
 *
 *   <button class="theme-toggle" type="button" aria-label="Dark mode" aria-pressed="false">
 *     <svg aria-hidden="true"><use href="/assets/icons/icons.svg#moon"></use></svg>
 *   </button>
 *
 * Theme choice (e.g. on a settings page): radio inputs with data-theme-choice and the values
 * light, dark or system. "system" clears the saved choice and follows the OS again.
 *
 *   <input type="radio" name="theme" value="system" data-theme-choice>
 *
 * @version 0.8.0 (Tailmind: external sprite + aria-pressed + theme choice radios)
 */

const STORAGE_KEY = 'theme';
const root = document.documentElement;
const media = window.matchMedia('(prefers-color-scheme: dark)');

function syncIcons(theme) {
  const icon = theme === 'dark' ? 'sun' : 'moon';

  document.querySelectorAll('.theme-toggle').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(theme === 'dark'));

    btn.querySelectorAll('use').forEach((use) => {
      const sprite = (use.getAttribute('href') || '').split('#')[0];
      use.setAttribute('href', `${sprite}#${icon}`);
    });
  });
}

// Radios show the saved choice, or "system" when nothing is saved
function syncChoices() {
  const saved = localStorage.getItem(STORAGE_KEY) || 'system';
  document.querySelectorAll('input[data-theme-choice]').forEach((input) => {
    input.checked = input.value === saved;
  });
}

function applyTheme(theme) {
  root.setAttribute('data-theme', theme);
  syncIcons(theme);
  syncChoices();
}

function handleToggleClick(e) {
  const btn = e.target.closest('.theme-toggle');
  if (!btn) return;

  const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  localStorage.setItem(STORAGE_KEY, next);
  applyTheme(next);
}

function handleChoiceChange(e) {
  const input = e.target.closest?.('input[data-theme-choice]');
  if (!input || !input.checked) return;

  if (input.value === 'system') {
    localStorage.removeItem(STORAGE_KEY);
    applyTheme(media.matches ? 'dark' : 'light');
  } else {
    localStorage.setItem(STORAGE_KEY, input.value);
    applyTheme(input.value);
  }
}

function handleSystemChange(e) {
  if (!localStorage.getItem(STORAGE_KEY)) {
    applyTheme(e.matches ? 'dark' : 'light');
  }
}

syncIcons(root.getAttribute('data-theme'));
syncChoices();
media.addEventListener('change', handleSystemChange);
document.addEventListener('click', handleToggleClick);
document.addEventListener('change', handleChoiceChange);