/**
 * Sidebar toggle — collapses the Tailmind sidebar.
 *
 * Toggles `layout-collapsed` on the layout element named in data-target.
 * Large screens: hides the sidebar column. Small screens: slides the sidebar in,
 * with the shared overlay behind it (assets/js/utils/overlay.js).
 * On small screens a click on the overlay or Escape closes the sidebar again.
 * aria-expanded on the button follows the sidebar's visibility.
 *
 * Usage:
 *   <div id="app" class="layout">…</div>
 *   <button class="sidebar-toggle" type="button" data-target="app">…</button>
 *
 * @version 0.2.0
 */

import { showOverlay, hideOverlay, onOverlayClick } from '../utils/overlay.js';

const COLLAPSED = 'layout-collapsed';
const desktop = window.matchMedia('(min-width: 64rem)'); // Tailwind `lg`

function isSidebarVisible(layout) {
  const collapsed = layout.classList.contains(COLLAPSED);
  return desktop.matches ? !collapsed : collapsed;
}

function getLayouts() {
  const ids = new Set(
    Array.from(document.querySelectorAll('.sidebar-toggle[data-target]'), (btn) => btn.dataset.target),
  );
  return Array.from(ids, (id) => document.getElementById(id)).filter(Boolean);
}

// Buttons' aria-expanded and the overlay follow the sidebar's state
function sync() {
  document.querySelectorAll('.sidebar-toggle[data-target]').forEach((btn) => {
    const layout = document.getElementById(btn.dataset.target);
    if (layout) btn.setAttribute('aria-expanded', String(isSidebarVisible(layout)));
  });

  getLayouts().forEach((layout) => {
    // The overlay is only used while the sidebar slides over the page (small screens)
    if (!desktop.matches && isSidebarVisible(layout)) {
      showOverlay(layout);
    } else {
      hideOverlay(layout);
    }
  });
}

// Close the slide-in sidebar on small screens
function closeMobileSidebars() {
  if (desktop.matches) return false;

  let closed = false;
  getLayouts().forEach((layout) => {
    if (isSidebarVisible(layout)) {
      layout.classList.remove(COLLAPSED);
      closed = true;
    }
  });

  if (closed) sync();
  return closed;
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('.sidebar-toggle');
  if (!btn) return;

  const layout = document.getElementById(btn.dataset.target);
  if (!layout) return;

  layout.classList.toggle(COLLAPSED);
  sync();
});

onOverlayClick(closeMobileSidebars);

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;

  if (closeMobileSidebars()) {
    document.querySelector('.sidebar-toggle')?.focus();
  }
});

// Moving between small and large screens: the sidebar keeps its state, the overlay follows
desktop.addEventListener('change', sync);
sync();
