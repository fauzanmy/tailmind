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
 * @version 0.7.0 (Tailmind: external sprite + aria-pressed)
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

function applyTheme(theme) {
  root.setAttribute('data-theme', theme);
  syncIcons(theme);
}

function handleToggleClick(e) {
  const btn = e.target.closest('.theme-toggle');
  if (!btn) return;

  const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  localStorage.setItem(STORAGE_KEY, next);
  applyTheme(next);
}

function handleSystemChange(e) {
  if (!localStorage.getItem(STORAGE_KEY)) {
    applyTheme(e.matches ? 'dark' : 'light');
  }
}

syncIcons(root.getAttribute('data-theme'));
media.addEventListener('change', handleSystemChange);
document.addEventListener('click', handleToggleClick);