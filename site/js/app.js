/* ==========================================================================
   IASDS Learning Portal — Main Application ES Module
   ========================================================================== */

import {
  getBookmarks,
  getCompletedSet,
  getLastOpened,
  getLessonStatus,
  getPreferredTheme,
  getPreferredViewMode,
  getReadingPrefs,
  isCompleted,
  markVisited,
  removeBookmark,
  resetAllProgress,
  saveReadingPref,
  saveTheme,
  saveViewMode,
  toggleCompleted,
} from './progress.js';
import { initLessonToc, initReadingProgressBar } from './toc.js';
import { initSearchPage } from './search.js';
import { initGlobalTimer, initPlannerPage } from './timer-planner.js';
import {
  EXAM_SCHEDULE,
  EXAM_VENUE,
  formatShortCountdown,
  getExamByCourse,
  getExamState,
  getNextUpcomingExam,
} from './exam-schedule.js';

const ICONS = {
  sun: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
  moon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
  smartphone: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/></svg>',
  monitor: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/></svg>',
  checkCircle: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/></svg>',
  clock: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  circle: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/></svg>',
  trash: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>',
};

let toastTimer = null;
function showToast(message) {
  const toast = document.getElementById('siteToast');
  if (!toast) return;
  toast.textContent = message;
  toast.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.hidden = true;
  }, 2400);
}

/* ---------- Theme Management ---------- */
function applyTheme(theme, persist = false) {
  const next = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = next;
  document.documentElement.classList.toggle('dark', next === 'dark');
  if (document.body) {
    document.body.classList.toggle('dark', next === 'dark');
  }
  if (persist) saveTheme(next);

  const btn = document.getElementById('siteThemeToggle');
  if (btn) {
    btn.innerHTML = next === 'dark' ? ICONS.sun : ICONS.moon;
    btn.setAttribute('aria-label', next === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    btn.title = next === 'dark' ? 'Switch to light theme (t)' : 'Switch to dark theme (t)';
  }

  window.dispatchEvent(new CustomEvent('iasds:themechange', { detail: { theme: next } }));
}

function toggleTheme() {
  const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  applyTheme(next, true);
  showToast(next === 'dark' ? 'Dark theme enabled' : 'Light theme enabled');
}

/* ---------- Mobile / Desktop View Mode Management ---------- */
const MATRIX_SELECTOR = '.matrix-grid, .mat-grid-3, .mat-grid-4, .mat3-grid, .mat3-aug-grid, .mat-bracket';

function adaptLessonForViewMode(mode) {
  const root = document.querySelector('.lesson-content');
  if (!root) return;

  // 1. Wrap bare tables in horizontal scroll wrappers once so real table alignment is preserved
  root.querySelectorAll('table').forEach((table) => {
    const parent = table.parentElement;
    if (
      !parent ||
      parent.classList.contains('mobile-scroll-wrap') ||
      parent.classList.contains('overflow-x-auto') ||
      parent.classList.contains('table-scroll') ||
      parent.classList.contains('table-wrap')
    ) {
      return;
    }
    const wrap = document.createElement('div');
    wrap.className = 'mobile-scroll-wrap';
    parent.insertBefore(wrap, table);
    wrap.appendChild(table);
  });

  // 1b. Ensure fixed-size SVGs without a viewBox get one so vector graphs scale cleanly without scrollbars
  root.querySelectorAll('svg').forEach((svg) => {
    if (!svg.getAttribute('viewBox')) {
      const w = parseFloat(svg.getAttribute('width') || '');
      const h = parseFloat(svg.getAttribute('height') || '');
      if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
        svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      }
    }
  });

  const isMobile = mode === 'mobile';

  // 2. Adapt inline multi-column grids (excluding matrices) & inline wide widths
  root.querySelectorAll('[style]').forEach((el) => {
    if (el.matches(MATRIX_SELECTOR)) return;

    if (isMobile) {
      const gtc = el.style.gridTemplateColumns;
      if (gtc && !/^\s*(?:1fr|minmax\(0,\s*1fr\))\s*$/i.test(gtc)) {
        if (!('origGridCols' in el.dataset)) {
          el.dataset.origGridCols = gtc;
        }
        el.dataset.mobileStack = 'true';
        el.style.gridTemplateColumns = 'minmax(0, 1fr)';
      }

      const mw = parseFloat(el.style.minWidth || '');
      if (Number.isFinite(mw) && mw >= 200 && el.style.minWidth.endsWith('px')) {
        if (!('origMinWidth' in el.dataset)) {
          el.dataset.origMinWidth = el.style.minWidth;
        }
        el.style.minWidth = '0px';
      }

      const w = parseFloat(el.style.width || '');
      if (Number.isFinite(w) && w >= 280 && el.style.width.endsWith('px') && !/^(SVG|CANVAS|IMG|TABLE)$/i.test(el.tagName)) {
        if (!('origWidth' in el.dataset)) {
          el.dataset.origWidth = el.style.width;
        }
        el.style.width = '100%';
      }
    } else {
      if ('origGridCols' in el.dataset) {
        el.style.gridTemplateColumns = el.dataset.origGridCols;
        delete el.dataset.origGridCols;
        delete el.dataset.mobileStack;
      }
      if ('origMinWidth' in el.dataset) {
        el.style.minWidth = el.dataset.origMinWidth;
        delete el.dataset.origMinWidth;
      }
      if ('origWidth' in el.dataset) {
        el.style.width = el.dataset.origWidth;
        delete el.dataset.origWidth;
      }
    }
  });
}

let fitMathTimer = null;
function fitLessonVisualsAndMath() {
  const root = document.querySelector('.lesson-content');
  if (!root) return;

  // 1. Auto-fit display equations so they are 100% visible without scrollbars unless genuinely oversized
  root.querySelectorAll('.katex-display').forEach((displayEl) => {
    const katexEl = displayEl.querySelector(':scope > .katex');
    if (!katexEl) return;
    katexEl.style.fontSize = '';
    delete displayEl.dataset.mathScroll;

    const availW = displayEl.clientWidth - 4;
    const contentW = katexEl.scrollWidth;
    if (availW <= 40 || contentW <= availW + 2) return;

    const ratio = availW / contentW;
    if (ratio >= 0.80) {
      // Scale gently (never below 80%) so it stays crisp and fits completely at once
      const pct = Math.max(80, Math.floor(ratio * 97));
      katexEl.style.fontSize = `${pct}%`;
    } else {
      // Genuinely wide formula: keep readable 84% size and allow smooth horizontal scroll
      katexEl.style.fontSize = '84%';
      displayEl.dataset.mathScroll = 'true';
    }
  });

  // 2. Auto-fit tables: try normal wrapping first, then compact tier, scroll only if genuinely too wide
  const isMobile = document.documentElement.dataset.view === 'mobile';
  root.querySelectorAll('table').forEach((table) => {
    const wrap = table.closest('.mobile-scroll-wrap, .overflow-x-auto, .table-scroll, .table-wrap');
    delete table.dataset.tableCompact;
    if (wrap) delete wrap.dataset.needsScroll;
    if (!isMobile || !wrap) return;

    const availW = wrap.clientWidth;
    if (availW <= 40) return;

    if (table.scrollWidth > availW + 4) {
      table.dataset.tableCompact = 'true';
      if (table.scrollWidth > availW + 4) {
        wrap.dataset.needsScroll = 'true';
      }
    }
  });
}

function scheduleFitLessonVisuals() {
  window.clearTimeout(fitMathTimer);
  fitMathTimer = window.setTimeout(() => {
    fitLessonVisualsAndMath();
  }, 80);
}

let lessonFitListenersBound = false;
function bindLessonFitListeners() {
  if (lessonFitListenersBound) return;
  const root = document.querySelector('.lesson-content');
  if (!root) return;
  lessonFitListenersBound = true;

  window.addEventListener('load', () => {
    fitLessonVisualsAndMath();
    window.setTimeout(fitLessonVisualsAndMath, 450);
  });
  window.addEventListener('resize', scheduleFitLessonVisuals);
  root.addEventListener('click', () => {
    window.setTimeout(fitLessonVisualsAndMath, 80);
  });
  root.addEventListener('toggle', scheduleFitLessonVisuals, true);
}

function applyViewMode(mode, persist = false) {
  const next = mode === 'mobile' ? 'mobile' : 'desktop';
  document.documentElement.dataset.view = next;
  if (persist) saveViewMode(next);

  const isNarrowDevice = Math.min(window.screen?.width || 1024, window.screen?.availWidth || 1024) <= 768;
  const vp = document.querySelector('meta[name="viewport"]');
  if (vp) {
    if (isNarrowDevice && next === 'desktop') {
      vp.setAttribute('content', 'width=1120');
    } else {
      vp.setAttribute('content', 'width=device-width, initial-scale=1.0');
    }
  }

  const btn = document.getElementById('siteViewModeToggle');
  if (btn) {
    btn.innerHTML = next === 'mobile' ? ICONS.monitor : ICONS.smartphone;
    btn.setAttribute('aria-label', next === 'mobile' ? 'Switch to desktop view' : 'Switch to mobile view');
    btn.title = next === 'mobile' ? 'Switch to Desktop View (v)' : 'Switch to Mobile View (v)';
    btn.setAttribute('aria-pressed', next === 'mobile' ? 'true' : 'false');
  }

  adaptLessonForViewMode(next);
  bindLessonFitListeners();

  window.dispatchEvent(new CustomEvent('iasds:viewmodechange', { detail: { view: next } }));
  window.requestAnimationFrame(() => {
    window.dispatchEvent(new Event('resize'));
    fitLessonVisualsAndMath();
  });
  window.setTimeout(() => {
    window.dispatchEvent(new Event('resize'));
    fitLessonVisualsAndMath();
  }, 180);
  window.setTimeout(fitLessonVisualsAndMath, 700);
}

function toggleViewMode() {
  const current = document.documentElement.dataset.view === 'mobile' ? 'mobile' : 'desktop';
  const next = current === 'mobile' ? 'desktop' : 'mobile';
  applyViewMode(next, true);
  showToast(next === 'mobile' ? 'Mobile View enabled' : 'Desktop View enabled');
}

/* ---------- Reading Controls & Focus Mode ---------- */
function applyReadingPrefs() {
  const prefs = getReadingPrefs();
  document.documentElement.dataset.fontSize = prefs.fontSize;
  document.documentElement.dataset.lineHeight = prefs.lineHeight;
  document.documentElement.dataset.focusMode = prefs.focusMode ? 'true' : 'false';
  document.documentElement.dataset.sidebarCollapsed = prefs.sidebarCollapsed ? 'true' : 'false';
  document.documentElement.dataset.tocCollapsed = prefs.tocCollapsed ? 'true' : 'false';

  const tocToggleBtn = document.getElementById('tocToggleBtn');
  if (tocToggleBtn) {
    const tocVisible = !prefs.focusMode && !prefs.tocCollapsed;
    tocToggleBtn.setAttribute('aria-expanded', tocVisible ? 'true' : 'false');
    tocToggleBtn.title = tocVisible ? 'Collapse On This Page' : 'Show On This Page';
  }

  document.querySelectorAll('[data-set-font]').forEach((btn) => {
    btn.setAttribute('aria-pressed', btn.dataset.setFont === prefs.fontSize ? 'true' : 'false');
  });
  document.querySelectorAll('[data-set-lh]').forEach((btn) => {
    btn.setAttribute('aria-pressed', btn.dataset.setLh === prefs.lineHeight ? 'true' : 'false');
  });
  const focusBtn = document.getElementById('focusModeToggle');
  if (focusBtn) {
    focusBtn.setAttribute('aria-pressed', prefs.focusMode ? 'true' : 'false');
    focusBtn.textContent = prefs.focusMode ? 'Exit focus mode' : 'Enter focus mode';
  }
}

function initReadingControls() {
  applyReadingPrefs();

  const menuBtn = document.getElementById('readingControlsBtn');
  const popover = document.getElementById('readingPopover');

  if (menuBtn && popover) {
    menuBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const willOpen = popover.hidden;
      popover.hidden = !willOpen;
      menuBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });

    document.addEventListener('click', (ev) => {
      if (!popover.hidden && !popover.contains(ev.target) && !menuBtn.contains(ev.target)) {
        popover.hidden = true;
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && !popover.hidden) {
        popover.hidden = true;
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.focus();
      }
    });
  }

  document.querySelectorAll('[data-set-font]').forEach((btn) => {
    btn.addEventListener('click', () => {
      saveReadingPref('fontSize', btn.dataset.setFont);
      applyReadingPrefs();
    });
  });

  document.querySelectorAll('[data-set-lh]').forEach((btn) => {
    btn.addEventListener('click', () => {
      saveReadingPref('lineHeight', btn.dataset.setLh);
      applyReadingPrefs();
    });
  });

  const focusBtn = document.getElementById('focusModeToggle');
  if (focusBtn) {
    focusBtn.addEventListener('click', () => {
      const next = document.documentElement.dataset.focusMode !== 'true';
      saveReadingPref('focusMode', next);
      applyReadingPrefs();
      window.dispatchEvent(new Event('resize'));
      window.setTimeout(() => window.dispatchEvent(new Event('resize')), 200);
      showToast(next ? 'Focus mode enabled' : 'Focus mode off');
    });
  }
}

/* ---------- Sidebar Drawer & Collapse ---------- */
function initSidebar() {
  const sidebar = document.getElementById('courseSidebar');
  const toggleBtn = document.getElementById('sidebarToggleBtn');
  const closeBtn = document.getElementById('sidebarCloseBtn');
  const backdrop = document.getElementById('sidebarBackdrop');

  if (!sidebar || !toggleBtn) return;

  const isMobile = () => window.innerWidth < 1024 || document.documentElement.dataset.view === 'mobile';

  const closeDrawer = () => {
    sidebar.dataset.open = 'false';
    if (backdrop) backdrop.hidden = true;
    toggleBtn.setAttribute('aria-expanded', 'false');
  };

  toggleBtn.addEventListener('click', () => {
    if (isMobile()) {
      const willOpen = sidebar.dataset.open !== 'true';
      sidebar.dataset.open = willOpen ? 'true' : 'false';
      if (backdrop) backdrop.hidden = !willOpen;
      toggleBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    } else {
      // Desktop collapse toggle
      if (document.documentElement.dataset.focusMode === 'true') {
        saveReadingPref('focusMode', false);
        saveReadingPref('sidebarCollapsed', false);
      } else {
        const nextCollapsed = document.documentElement.dataset.sidebarCollapsed !== 'true';
        saveReadingPref('sidebarCollapsed', nextCollapsed);
      }
      applyReadingPrefs();
      window.dispatchEvent(new Event('resize'));
      window.setTimeout(() => window.dispatchEvent(new Event('resize')), 200);
    }
  });

  if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
  if (backdrop) backdrop.addEventListener('click', closeDrawer);
  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && sidebar.dataset.open === 'true') {
      closeDrawer();
    }
  });

  // Right "On This Page" TOC collapse / expand buttons (desktop)
  const tocToggleBtn = document.getElementById('tocToggleBtn');
  const tocCollapseBtn = document.getElementById('tocCollapseBtn');

  const setTocCollapsed = (collapsed) => {
    if (!collapsed && document.documentElement.dataset.focusMode === 'true') {
      saveReadingPref('focusMode', false);
    }
    saveReadingPref('tocCollapsed', collapsed);
    applyReadingPrefs();
    window.dispatchEvent(new Event('resize'));
    window.setTimeout(() => window.dispatchEvent(new Event('resize')), 200);
  };

  if (tocCollapseBtn) {
    tocCollapseBtn.addEventListener('click', () => setTocCollapsed(true));
  }

  if (tocToggleBtn) {
    tocToggleBtn.addEventListener('click', () => {
      const currentlyHidden =
        document.documentElement.dataset.focusMode === 'true' ||
        document.documentElement.dataset.tocCollapsed === 'true';
      setTocCollapsed(!currentlyHidden);
    });
  }
}

/* ---------- Dialog Helpers ---------- */
function initDialogs() {
  document.querySelectorAll('dialog.site-dialog').forEach((dialog) => {
    dialog.addEventListener('click', (ev) => {
      if (ev.target === dialog) dialog.close();
    });
    dialog.querySelectorAll('[data-close-dialog]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
    });
  });

  const helpBtn = document.getElementById('shortcutsHelpBtn');
  const helpDialog = document.getElementById('shortcutsDialog');
  if (helpBtn && helpDialog) {
    helpBtn.addEventListener('click', () => {
      if (helpDialog.open) helpDialog.close();
      else helpDialog.showModal();
    });
  }

  // Reset progress trigger + confirmation dialog
  const resetDialog = document.getElementById('resetProgressDialog');
  const confirmResetBtn = document.getElementById('confirmResetBtn');
  document.querySelectorAll('[data-open-reset-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (resetDialog) resetDialog.showModal();
    });
  });

  if (confirmResetBtn && resetDialog) {
    confirmResetBtn.addEventListener('click', () => {
      resetAllProgress();
      resetDialog.close();
      showToast('All study progress and bookmarks cleared');
      window.setTimeout(() => window.location.reload(), 350);
    });
  }
}

/* ---------- Home Page Hydration ---------- */
function initHomePage() {
  const completed = getCompletedSet();
  const root = document.documentElement.dataset.root || './';

  // Per-course cards
  const cards = Array.from(document.querySelectorAll('[data-course-card]'));
  let totalLessons = 0;
  let totalDone = 0;

  for (const card of cards) {
    const lessonIds = (card.dataset.lessonIds || '').split(',').filter(Boolean);
    const done = lessonIds.filter((id) => completed.has(id)).length;
    totalLessons += lessonIds.length;
    totalDone += done;
    const pct = lessonIds.length ? Math.round((done / lessonIds.length) * 100) : 0;

    const textEl = card.querySelector('[data-course-progress-text]');
    const pctEl = card.querySelector('[data-course-progress-pct]');
    const fillEl = card.querySelector('[data-course-progress-fill]');
    if (textEl) textEl.textContent = `${done} / ${lessonIds.length}`;
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (fillEl) fillEl.style.width = `${pct}%`;
  }

  // Overall progress bar
  const overallDoneEl = document.getElementById('overallCompletedCount');
  const overallPctEl = document.getElementById('overallProgressPct');
  const overallFillEl = document.getElementById('overallProgressFill');
  const overallPct = totalLessons ? Math.round((totalDone / totalLessons) * 100) : 0;
  if (overallDoneEl) overallDoneEl.textContent = `${totalDone} / ${totalLessons}`;
  if (overallPctEl) overallPctEl.textContent = `${overallPct}%`;
  if (overallFillEl) overallFillEl.style.width = `${overallPct}%`;

  // Compact single-row Continue bar
  const continueBar = document.getElementById('continueBar');
  const last = getLastOpened();
  if (continueBar && last && last.url) {
    continueBar.hidden = false;
    const titleEl = document.getElementById('continueTitle');
    const courseEl = document.getElementById('continueCourse');
    const linkEl = document.getElementById('continueLink');
    if (titleEl) titleEl.textContent = last.title;
    if (courseEl) courseEl.textContent = last.courseCode || '';
    if (linkEl) linkEl.href = `${root}${last.url}`;
  }

  // Saved Bookmarks count badge on Study Tools doorway card
  const bmCountEl = document.getElementById('homeBookmarkCount');
  if (bmCountEl) {
    bmCountEl.textContent = String(getBookmarks().length);
  }
}

/* ---------- Dedicated Bookmarks Page Hydration ---------- */
function initBookmarksPage() {
  const root = document.documentElement.dataset.root || '../';
  const listEl = document.getElementById('savedBookmarksList');
  const emptyEl = document.getElementById('bookmarksEmptyState');
  if (!listEl) return;

  const render = () => {
    const bookmarks = getBookmarks();
    if (!bookmarks.length) {
      listEl.hidden = true;
      if (emptyEl) emptyEl.hidden = false;
      return;
    }

    if (emptyEl) emptyEl.hidden = true;
    listEl.hidden = false;
    listEl.innerHTML = '';

    for (const bm of bookmarks) {
      const li = document.createElement('li');
      li.className = 'saved-list__item';

      const link = document.createElement('a');
      link.className = 'saved-list__link';
      link.href = `${root}${bm.url}`;
      const titleSpan = document.createElement('span');
      titleSpan.textContent = bm.headingText;
      const subSpan = document.createElement('span');
      subSpan.className = 'saved-list__sub';
      subSpan.textContent = `${bm.courseCode} · ${bm.lessonTitle}`;
      link.appendChild(titleSpan);
      link.appendChild(subSpan);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn--ghost btn--icon';
      delBtn.setAttribute('aria-label', `Remove saved section ${bm.headingText}`);
      delBtn.title = 'Remove bookmark';
      delBtn.innerHTML = ICONS.trash;
      delBtn.addEventListener('click', () => {
        removeBookmark(bm.id);
        render();
        showToast('Bookmark removed');
      });

      li.appendChild(link);
      li.appendChild(delBtn);
      listEl.appendChild(li);
    }
  };

  render();
}

/* ---------- Course Page Hydration ---------- */
function initCoursePage() {
  const rows = Array.from(document.querySelectorAll('[data-lesson-row]'));
  const total = rows.length;
  let completedCount = 0;

  for (const row of rows) {
    const id = row.dataset.lessonId;
    const status = getLessonStatus(id);
    if (status === 'completed') completedCount++;
    row.dataset.status = status;

    const badge = row.querySelector('[data-status-badge]');
    if (badge) {
      badge.dataset.status = status;
      if (status === 'completed') {
        badge.innerHTML = `${ICONS.checkCircle}<span>Completed</span>`;
      } else if (status === 'in-progress') {
        badge.innerHTML = `${ICONS.clock}<span>In progress</span>`;
      } else {
        badge.innerHTML = `${ICONS.circle}<span>Not started</span>`;
      }
    }
  }

  const pct = total ? Math.round((completedCount / total) * 100) : 0;
  const countEl = document.getElementById('courseCompletedText');
  const pctEl = document.getElementById('courseProgressPct');
  const fillEl = document.getElementById('courseProgressFill');
  if (countEl) countEl.textContent = `${completedCount} of ${total} lessons completed`;
  if (pctEl) pctEl.textContent = `${pct}%`;
  if (fillEl) fillEl.style.width = `${pct}%`;

  // Filter chips
  const filters = document.getElementById('courseFilterBar');
  const emptyMsg = document.getElementById('courseFilterEmpty');
  if (filters) {
    filters.addEventListener('click', (ev) => {
      const chip = ev.target.closest('.filter-chip');
      if (!chip) return;
      const filter = chip.dataset.filter || 'all';
      filters.querySelectorAll('.filter-chip').forEach((c) => {
        c.setAttribute('aria-pressed', c === chip ? 'true' : 'false');
      });
      let visible = 0;
      for (const row of rows) {
        let show = true;
        if (filter === 'stars-3') {
          show = row.dataset.stars === '3';
        } else if (filter.startsWith('scope-')) {
          const targetScope = filter.slice(6);
          const scopes = (row.dataset.scopes || '').split(',');
          show = scopes.includes(targetScope);
        } else if (filter !== 'all') {
          show = row.dataset.status === filter;
        }
        row.hidden = !show;
        if (show) visible++;
      }
      if (emptyMsg) emptyMsg.hidden = visible > 0;
    });
  }
}

/* ---------- Exam Prep Hub Hydration ---------- */
function initExamPrepPage() {
  const rows = Array.from(document.querySelectorAll('[data-exam-lesson-row]'));
  const countEl = document.getElementById('examResultsCount');
  const emptyEl = document.getElementById('examFilterEmpty');

  for (const row of rows) {
    const id = row.dataset.lessonId;
    const status = getLessonStatus(id);
    row.dataset.status = status;
    const badge = row.querySelector('[data-status-badge]');
    if (badge) {
      badge.dataset.status = status;
      if (status === 'completed') {
        badge.innerHTML = `${ICONS.checkCircle}<span>Completed</span>`;
      } else if (status === 'in-progress') {
        badge.innerHTML = `${ICONS.clock}<span>In progress</span>`;
      } else {
        badge.innerHTML = `${ICONS.circle}<span>Not started</span>`;
      }
    }
  }

  let activeScope = 'all';
  let activeStars = 'all';
  let activeCourse = 'all';

  const applyFilters = () => {
    let visible = 0;
    for (const row of rows) {
      const scopes = (row.dataset.scopes || '').split(',');
      const matchScope = activeScope === 'all' || scopes.includes(activeScope);
      const matchStars = activeStars === 'all' || row.dataset.stars === activeStars;
      const matchCourse = activeCourse === 'all' || row.dataset.course === activeCourse;
      const show = matchScope && matchStars && matchCourse;
      row.hidden = !show;
      if (show) visible++;
    }
    if (countEl) {
      countEl.textContent = `Showing ${visible} of ${rows.length} lessons`;
    }
    if (emptyEl) {
      emptyEl.hidden = visible > 0;
    }
  };

  const bindGroup = (groupId, setter) => {
    const group = document.getElementById(groupId);
    if (!group) return;
    group.addEventListener('click', (ev) => {
      const chip = ev.target.closest('.filter-chip');
      if (!chip) return;
      group.querySelectorAll('.filter-chip').forEach((c) => {
        c.setAttribute('aria-pressed', c === chip ? 'true' : 'false');
      });
      setter(chip.dataset.val || 'all');
      applyFilters();
    });
  };

  bindGroup('examScopeFilters', (val) => {
    activeScope = val;
  });
  bindGroup('examStarFilters', (val) => {
    activeStars = val;
  });
  bindGroup('examCourseFilters', (val) => {
    activeCourse = val;
  });

  applyFilters();
}

/* ---------- Lesson Page Hydration ---------- */
function initLessonPage() {
  const metaEl = document.getElementById('lessonMetaData');
  if (!metaEl) return;

  const lessonMeta = {
    id: metaEl.dataset.lessonId,
    title: metaEl.dataset.lessonTitle,
    courseCode: metaEl.dataset.courseCode,
    courseName: metaEl.dataset.courseName,
    url: metaEl.dataset.lessonUrl,
  };

  // Mark visited & update "Continue where you left off"
  markVisited(lessonMeta);

  // Sync sidebar completion icons & progress bar
  const syncSidebarAndButton = () => {
    const done = isCompleted(lessonMeta.id);
    const btn = document.getElementById('markCompleteBtn');
    if (btn) {
      btn.setAttribute('aria-pressed', done ? 'true' : 'false');
      btn.classList.toggle('btn--success', done);
      btn.classList.toggle('btn--secondary', !done);
      btn.innerHTML = done
        ? `${ICONS.checkCircle}<span>Completed</span>`
        : `${ICONS.circle}<span>Mark as complete</span>`;
    }

    const completedSet = getCompletedSet();
    const sidebarLinks = Array.from(document.querySelectorAll('.sidebar-nav-link[data-lesson-id]'));
    let courseDone = 0;
    for (const link of sidebarLinks) {
      const isDone = completedSet.has(link.dataset.lessonId);
      if (isDone) courseDone++;
      link.dataset.completed = isDone ? 'true' : 'false';
      const iconSlot = link.querySelector('.sidebar-nav-link__icon');
      if (iconSlot) {
        iconSlot.innerHTML = isDone ? ICONS.checkCircle : ICONS.circle;
      }
    }

    const pct = sidebarLinks.length ? Math.round((courseDone / sidebarLinks.length) * 100) : 0;
    const textEl = document.getElementById('sidebarProgressText');
    const fillEl = document.getElementById('sidebarProgressFill');
    if (textEl) textEl.textContent = `${courseDone}/${sidebarLinks.length} done`;
    if (fillEl) fillEl.style.width = `${pct}%`;
  };

  syncSidebarAndButton();

  const toggleLessonComplete = () => {
    const nowDone = toggleCompleted(lessonMeta.id);
    syncSidebarAndButton();
    showToast(nowDone ? 'Lesson marked as complete' : 'Lesson marked as incomplete');
  };

  const completeBtn = document.getElementById('markCompleteBtn');
  if (completeBtn) {
    completeBtn.addEventListener('click', toggleLessonComplete);
  }

  initReadingProgressBar();
  initLessonToc(lessonMeta, showToast);

  return { toggleLessonComplete };
}

/* ---------- Global Keyboard Shortcuts ---------- */
function initKeyboardShortcuts(lessonActions) {
  const root = document.documentElement.dataset.root || './';
  let isNavigating = false;

  const isTyping = (target) => {
    if (!target) return false;
    const tag = (target.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
  };

  document.addEventListener('keydown', (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat) return;
    if (isTyping(ev.target)) return;

    if (ev.key === '/') {
      ev.preventDefault();
      ev.stopPropagation();
      const searchInput = document.getElementById('searchInput');
      if (searchInput) {
        searchInput.focus();
        searchInput.select();
      } else if (!isNavigating) {
        isNavigating = true;
        window.location.href = `${root}search/index.html`;
      }
      return;
    }

    if (ev.key === 't' || ev.key === 'T') {
      ev.preventDefault();
      toggleTheme();
      return;
    }

    if (ev.key === 'v' || ev.key === 'V') {
      ev.preventDefault();
      toggleViewMode();
      return;
    }

    if (ev.key === '?') {
      ev.preventDefault();
      const dialog = document.getElementById('shortcutsDialog');
      if (dialog) {
        if (dialog.open) dialog.close();
        else dialog.showModal();
      }
      return;
    }

    if (ev.key === 'm' || ev.key === 'M') {
      if (lessonActions && lessonActions.toggleLessonComplete) {
        ev.preventDefault();
        lessonActions.toggleLessonComplete();
      }
      return;
    }

    if (ev.key === 'ArrowLeft') {
      const prev = document.getElementById('prevLessonLink');
      if (prev && prev.href && !isNavigating) {
        ev.preventDefault();
        isNavigating = true;
        window.location.href = prev.href;
      }
      return;
    }

    if (ev.key === 'ArrowRight') {
      const next = document.getElementById('nextLessonLink');
      if (next && next.href && !isNavigating) {
        ev.preventDefault();
        isNavigating = true;
        window.location.href = next.href;
      }
    }
  });
}

/* ---------- Exam Countdown, Official Routine & Course Pacing ---------- */
function formatPace(incompleteCount, state) {
  if (state.status === 'done') return 'Exam completed';
  if (incompleteCount <= 0) return 'All lessons completed';
  if (state.status === 'live') return `${incompleteCount} left · Exam today`;
  const days = Math.max(1, state.daysCeil);
  const perDay = Math.ceil(incompleteCount / days);
  return `${incompleteCount} left · ~${perDay}/day needed`;
}

function initExamScheduleUi() {
  const banner = document.getElementById('nextExamBanner');
  const routineRows = Array.from(document.querySelectorAll('[data-routine-row]'));
  const courseCards = Array.from(document.querySelectorAll('[data-course-card][data-course-code]'));
  const courseStrip = document.querySelector('[data-course-exam-strip]');

  if (!banner && !routineRows.length && !courseCards.length && !courseStrip) return;

  const root = document.documentElement.dataset.root || './';
  const completed = getCompletedSet();

  // Build quick map of courseCode -> { total, done } from DOM cards or search-index.json
  const courseStats = new Map();
  courseCards.forEach((card) => {
    const code = card.dataset.courseCode;
    const ids = (card.dataset.lessonIds || '').split(',').filter(Boolean);
    const done = ids.filter((id) => completed.has(id)).length;
    courseStats.set(code, { total: ids.length, done });
  });
  if (courseStrip) {
    const code = courseStrip.dataset.courseExamStrip;
    const ids = (courseStrip.dataset.lessonIds || '').split(',').filter(Boolean);
    const done = ids.filter((id) => completed.has(id)).length;
    courseStats.set(code, { total: ids.length, done });
  }

  const updateAll = () => {
    const now = Date.now();
    const nextExam = getNextUpcomingExam(now);

    // 1. Update Next Exam Countdown Banner
    if (banner) {
      const kickerEl = banner.querySelector('[data-next-exam-kicker]');
      const titleEl = banner.querySelector('[data-next-exam-title]');
      const metaEl = banner.querySelector('[data-next-exam-meta]');
      const progEl = banner.querySelector('[data-next-exam-progress]');
      const daysEl = banner.querySelector('[data-cd-days]');
      const hrsEl = banner.querySelector('[data-cd-hours]');
      const minsEl = banner.querySelector('[data-cd-mins]');
      const reviseLink = banner.querySelector('[data-next-exam-revise]');
      const planLink = banner.querySelector('[data-next-exam-plan]');

      if (!nextExam) {
        banner.dataset.examState = 'all-done';
        if (kickerEl) kickerEl.textContent = `ALL EXAMS COMPLETED · ${EXAM_VENUE.toUpperCase()}`;
        if (titleEl) titleEl.textContent = 'All 7 Annual Exams Finished!';
        if (metaEl) metaEl.textContent = '1st Year Honours Annual Exam 2026 schedule completed.';
        if (progEl) progEl.textContent = '';
        if (daysEl) daysEl.textContent = '0';
        if (hrsEl) hrsEl.textContent = '0';
        if (minsEl) minsEl.textContent = '0';
      } else {
        const st = getExamState(nextExam, now);
        banner.dataset.examState = st.status;
        if (kickerEl) {
          kickerEl.textContent =
            st.status === 'live'
              ? `EXAM IN PROGRESS · ${EXAM_VENUE.toUpperCase()}`
              : `NEXT EXAM · ${EXAM_VENUE.toUpperCase()}`;
        }
        if (titleEl) titleEl.textContent = `${nextExam.displayCode}: ${nextExam.courseName}`;
        if (metaEl) {
          metaEl.textContent = `${nextExam.shortDay}, ${nextExam.dateLabel} · ${nextExam.timeLabel} · ${nextExam.credits} Credits`;
        }
        if (daysEl) daysEl.textContent = String(st.days).padStart(2, '0');
        if (hrsEl) hrsEl.textContent = String(st.hours).padStart(2, '0');
        if (minsEl) minsEl.textContent = String(st.mins).padStart(2, '0');
        if (reviseLink) reviseLink.setAttribute('href', `${root}${nextExam.courseUrl}`);
        if (planLink) planLink.setAttribute('href', `${root}planner/index.html?exam=${nextExam.courseCode}`);

        const stat = courseStats.get(nextExam.courseCode);
        if (progEl && stat && stat.total > 0) {
          const pct = Math.round((stat.done / stat.total) * 100);
          const left = Math.max(0, stat.total - stat.done);
          progEl.textContent = `Your progress: ${stat.done}/${stat.total} lessons (${pct}%) · ${formatPace(left, st)}`;
        }
      }
    }

    // 2. Update Course Cards on Homepage
    courseCards.forEach((card) => {
      const code = card.dataset.courseCode;
      const ex = getExamByCourse(code);
      if (!ex) return;
      const st = getExamState(ex, now);
      const cdEl = card.querySelector('[data-course-exam-cd]');
      const paceEl = card.querySelector('[data-course-exam-pace]');
      const isNext = nextExam && nextExam.courseCode === code;
      card.dataset.examState = isNext ? 'next' : st.status;
      if (cdEl) {
        cdEl.textContent = isNext && st.status === 'upcoming' ? `Next · ${formatShortCountdown(st)}` : formatShortCountdown(st);
        cdEl.dataset.state = isNext ? 'next' : st.status;
      }
      const stat = courseStats.get(code);
      if (paceEl && stat) {
        paceEl.textContent = formatPace(Math.max(0, stat.total - stat.done), st);
      }
    });

    // 3. Update Course Page Exam Strip
    if (courseStrip) {
      const code = courseStrip.dataset.courseExamStrip;
      const ex = getExamByCourse(code);
      if (ex) {
        const st = getExamState(ex, now);
        const cdEl = courseStrip.querySelector('[data-course-strip-cd]');
        const paceEl = courseStrip.querySelector('[data-course-strip-pace]');
        const isNext = nextExam && nextExam.courseCode === code;
        if (cdEl) {
          cdEl.textContent = formatShortCountdown(st);
          cdEl.dataset.state = isNext ? 'next' : st.status;
        }
        const stat = courseStats.get(code);
        if (paceEl && stat) {
          paceEl.textContent = formatPace(Math.max(0, stat.total - stat.done), st);
        }
      }
    }

    // 4. Update Official Routine Rows on Exam Prep Hub
    routineRows.forEach((row) => {
      const code = row.dataset.courseCode;
      const ex = getExamByCourse(code);
      if (!ex) return;
      const st = getExamState(ex, now);
      const isNext = nextExam && nextExam.courseCode === code;
      const stateKey = isNext ? (st.status === 'live' ? 'live' : 'next') : st.status;
      row.dataset.state = stateKey;
      const statusEl = row.querySelector('[data-routine-status]');
      if (statusEl) {
        if (stateKey === 'live') statusEl.textContent = 'In Progress';
        else if (stateKey === 'next') statusEl.textContent = `Next Up · ${formatShortCountdown(st)}`;
        else if (stateKey === 'done') statusEl.textContent = 'Completed';
        else statusEl.textContent = formatShortCountdown(st);
      }
      const paceEl = row.querySelector('[data-routine-pace]');
      const stat = courseStats.get(code);
      if (paceEl && stat) {
        paceEl.textContent = `${stat.done}/${stat.total} done · ${formatPace(Math.max(0, stat.total - stat.done), st)}`;
      }
    });
  };

  updateAll();

  // On Exam Prep Hub, fetch search-index.json once to enrich routine rows & banner with lesson completion stats
  if (courseStats.size === 0 && (banner || routineRows.length)) {
    fetch(`${root}data/search-index.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data || !Array.isArray(data.documents)) return;
        const grouped = new Map();
        for (const d of data.documents) {
          if (!grouped.has(d.courseCode)) grouped.set(d.courseCode, { total: 0, done: 0 });
          const g = grouped.get(d.courseCode);
          g.total += 1;
          if (completed.has(d.id)) g.done += 1;
        }
        grouped.forEach((v, k) => courseStats.set(k, v));
        updateAll();
      })
      .catch(() => {});
  }

  window.setInterval(updateAll, 30000);
}

/* ---------- Boot ---------- */
function boot() {
  // Apply saved or system theme
  applyTheme(getPreferredTheme(), false);
  // Apply saved or device-appropriate view mode
  applyViewMode(getPreferredViewMode(), false);

  const themeBtn = document.getElementById('siteThemeToggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', toggleTheme);
  }

  const viewBtn = document.getElementById('siteViewModeToggle');
  if (viewBtn) {
    viewBtn.addEventListener('click', toggleViewMode);
  }

  // Respect system preference changes if the user has not set a manual preference
  if (window.matchMedia) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', (ev) => {
      try {
        if (!window.localStorage.getItem('iasds_theme_v1')) {
          applyTheme(ev.matches ? 'dark' : 'light', false);
        }
      } catch {
        // ignore
      }
    });
  }

  initReadingControls();
  initSidebar();
  initDialogs();
  initGlobalTimer(showToast);

  const pageType = document.body ? document.body.dataset.page : '';
  let lessonActions = null;

  if (pageType === 'home') {
    initHomePage();
    initExamScheduleUi();
  } else if (pageType === 'course') {
    initCoursePage();
    initExamScheduleUi();
  } else if (pageType === 'exam-prep') {
    initExamPrepPage();
    initExamScheduleUi();
  } else if (pageType === 'bookmarks') {
    initBookmarksPage();
  } else if (pageType === 'planner') {
    initPlannerPage(showToast);
  } else if (pageType === 'lesson') {
    lessonActions = initLessonPage();
    const metaEl = document.getElementById('lessonMetaData');
    if (metaEl) {
      import('./qmhbot.js')
        .then(({ initQmhBot }) => {
          initQmhBot(
            {
              id: metaEl.dataset.lessonId,
              title: metaEl.dataset.lessonTitle,
              courseCode: metaEl.dataset.courseCode,
              courseName: metaEl.dataset.courseName,
              url: metaEl.dataset.lessonUrl,
            },
            showToast
          );
        })
        .catch(() => {});
    }
  } else if (pageType === 'search') {
    initSearchPage();
  }

  initKeyboardShortcuts(lessonActions);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
