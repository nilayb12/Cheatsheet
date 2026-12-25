// ── Inline SVG icons ──
const ICON_LIVE = `<svg viewBox="0 0 24 24" aria-hidden="true">
  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
  <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
</svg>`;

const ICON_SOURCE = `<svg viewBox="0 0 24 24" aria-hidden="true">
  <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35
           6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0
           19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1
           5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0
           5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/>
</svg>`;

const STATUS_LABEL = { live: 'live', wip: 'wip', archived: 'archived' };
const STATUS_CLASS = { live: 'badge-live', wip: 'badge-wip', archived: 'badge-archived' };
const STATUS_ORDER = { live: 0, wip: 1, archived: 2 };
const VALID_STATUSES = new Set(['live', 'wip', 'archived']);
const VALID_PATH_RE  = /^[a-zA-Z0-9_-]+$/;

/** Used for source links when the page isn't served from github.io (e.g. locally). */
const FALLBACK_REPO = 'https://github.com/nilayb12/Cheatsheet';

// ─────────────────────────────────────────────────────────────
//  Helpers
// ─────────────────────────────────────────────────────────────

/** Escapes text from projects.json before it goes into an HTML template. */
function esc(value) {
  return String(value).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
}

/** Lowercases and treats _ - . / as spaces, so "pyspark databricks" finds "PySpark_Databricks". */
function normalise(text) {
  return text.toLowerCase().replace(/[\s_\-./]+/g, ' ').trim();
}

// ─────────────────────────────────────────────────────────────
//  Validation
// ─────────────────────────────────────────────────────────────

/** Errors make an entry unusable (it is skipped); warnings are only logged. */
function validateEntry(p, idx) {
  const errors = [];
  const warnings = [];
  if (typeof p !== 'object' || p === null || Array.isArray(p))
    return { errors: [`projects.json[${idx}]: entry must be an object`], warnings };

  const label = `projects.json[${idx}] ("${p.name || '?'}")`;
  if (typeof p.name !== 'string' || !p.name.trim())
    errors.push(`${label}: "name" is required and must be a non-empty string`);
  if (typeof p.path !== 'string' || !VALID_PATH_RE.test(p.path))
    errors.push(`${label}: "path" is required and can only contain letters, numbers, hyphens, and underscores`);
  if ('desc'   in p && typeof p.desc !== 'string') errors.push(`${label}: "desc" must be a string`);
  if ('icon'   in p && typeof p.icon !== 'string') errors.push(`${label}: "icon" must be a string`);
  if ('status' in p && !VALID_STATUSES.has(p.status)) errors.push(`${label}: "status" must be one of: live, wip, archived`);
  if ('tags'   in p && !(Array.isArray(p.tags) && p.tags.every(t => typeof t === 'string' && t.trim())))
    errors.push(`${label}: "tags" must be an array of non-empty strings`);
  if (p.lastUpdated && Number.isNaN(Date.parse(p.lastUpdated)))
    warnings.push(`${label}: "lastUpdated" is not a valid date`);

  const known = new Set(['name', 'path', 'desc', 'icon', 'status', 'tags', 'lastUpdated']);
  Object.keys(p).forEach(k => {
    if (!known.has(k)) warnings.push(`${label}: unknown field "${k}"`);
  });
  return { errors, warnings };
}

function validatePayload(data) {
  let raw;
  if (Array.isArray(data)) { raw = data; }
  else if (data && typeof data === 'object' && Array.isArray(data.projects)) { raw = data.projects; }
  else throw new Error('projects.json must be an array or an object with a "projects" array.');

  let totalWarnings = 0;
  const valid = [];
  raw.forEach((entry, idx) => {
    const { errors, warnings } = validateEntry(entry, idx);
    warnings.forEach(w => console.warn(`⚠ ${w}`));
    errors.forEach(e => console.error(`✖ ${e} — entry skipped`));
    totalWarnings += warnings.length + errors.length;
    if (!errors.length) valid.push(entry);
  });

  const seen = new Set();
  const deduped = valid.filter(p => { if (seen.has(p.path)) return false; seen.add(p.path); return true; });

  totalWarnings === 0
    ? console.info(`✔ projects.json: ${deduped.length} project(s) loaded.`)
    : console.warn(`projects.json: ${deduped.length} project(s) loaded with ${totalWarnings} warning(s).`);

  return { projects: deduped };
}

// ─────────────────────────────────────────────────────────────
//  Rendering
// ─────────────────────────────────────────────────────────────

function sourceUrl(projectPath) {
  try {
    const { hostname, pathname } = window.location;
    const parts = hostname.split('.');
    if (parts.length >= 3 && parts[1] === 'github' && parts[2] === 'io') {
      const user = parts[0];
      const repo = pathname.split('/').filter(Boolean)[0] || '';
      if (repo) return `https://github.com/${user}/${repo}/tree/main/${projectPath}`;
    }
  } catch (_) {}
  return `${FALLBACK_REPO}/tree/main/${projectPath}`;
}

const relativeTime = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

/**
 * Formats an ISO date as a relative label ("3 days ago") plus the absolute date.
 * Counts calendar days in the visitor's time zone, so late last night is "yesterday".
 */
function formatUpdated(iso) {
  const date = new Date(iso || NaN);
  if (Number.isNaN(date.getTime())) return null;

  const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.max(0, Math.round((startOfDay(new Date()) - startOfDay(date)) / 86400000));

  let relative;
  if (days < 7)        relative = relativeTime.format(-days, 'day');
  else if (days < 30)  relative = relativeTime.format(-Math.floor(days / 7), 'week');
  else if (days < 365) relative = relativeTime.format(-Math.floor(days / 30), 'month');
  else                 relative = relativeTime.format(-Math.floor(days / 365), 'year');

  const absolute = date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  return { relative, absolute };
}

/** Filter/sort values for each row, keyed by its <tr>. */
const rowData = new WeakMap();

/** Renders one <tr> for a project entry. */
function renderRow(p) {
  const tr     = document.createElement('tr');
  const tags   = p.tags || [];
  const status = p.status || 'live';
  const name   = esc(p.name);

  rowData.set(tr, {
    search:  normalise(`${p.name} ${p.path} ${p.desc || ''} ${tags.join(' ')}`),
    tags:    tags.map(t => t.toLowerCase()),
    name:    p.name,
    status:  STATUS_ORDER[status],
    updated: Date.parse(p.lastUpdated || '') || null,
  });

  const none     = '<span class="td-none">—</span>';
  const tagsHtml = tags.map(t => `<span class="tag">${esc(t)}</span>`).join('');
  const updated  = formatUpdated(p.lastUpdated);
  const updatedHtml = updated
    ? `<time class="td-updated" datetime="${esc(p.lastUpdated)}" title="${esc(updated.absolute)}">${updated.relative}</time>
       <span class="td-updated-abs">${esc(updated.absolute)}</span>`
    : none;

  tr.innerHTML = `
    <th scope="row" class="col-name">
      <a class="td-name-link" href="${p.path}/" target="_blank" rel="noopener">
        ${p.icon ? `<span class="td-icon" aria-hidden="true">${esc(p.icon)}</span>` : ''}
        <span class="td-name">${name}</span>
        <span class="td-path">./${p.path}/</span>
      </a>
    </th>
    <td class="col-desc${p.desc ? '' : ' is-empty'}">
      ${p.desc ? `<span class="td-desc">${esc(p.desc)}</span>` : none}
    </td>
    <td class="col-tags${tags.length ? '' : ' is-empty'}">
      ${tags.length ? `<div class="td-tags">${tagsHtml}</div>` : none}
    </td>
    <td class="col-status">
      <span class="badge ${STATUS_CLASS[status]}">${STATUS_LABEL[status]}</span>
    </td>
    <td class="col-updated${updated ? '' : ' is-empty'}">${updatedHtml}</td>
    <td class="col-actions">
      <div class="td-actions">
        <a class="td-action" href="${p.path}/" target="_blank" rel="noopener">
          ${ICON_LIVE} Live<span class="sr-only"> site: ${name}, opens in new tab</span>
        </a>
        <a class="td-action" href="${sourceUrl(p.path)}" target="_blank" rel="noopener">
          ${ICON_SOURCE} Source<span class="sr-only"> code: ${name}, opens in new tab</span>
        </a>
      </div>
    </td>
  `;
  return tr;
}

// ─────────────────────────────────────────────────────────────
//  Sorting
// ─────────────────────────────────────────────────────────────

/** Current sort state */
const sortState = { col: null, dir: 'asc' };

function initSort() {
  document.querySelectorAll('.sort-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const col = btn.dataset.col;
      if (sortState.col === col) {
        sortState.dir = sortState.dir === 'asc' ? 'desc' : 'asc';
      } else {
        sortState.col = col;
        sortState.dir = 'asc';
      }
      updateSortUI();
      sortRows();
      const status = document.getElementById('sort-status');
      if (status) status.textContent =
        `Sorted by ${btn.textContent.trim()}, ${sortState.dir === 'asc' ? 'ascending' : 'descending'}`;
    });
  });
}

function updateSortUI() {
  document.querySelectorAll('.sort-btn').forEach(btn => {
    const isActive = btn.dataset.col === sortState.col;
    btn.classList.toggle('active', isActive);
    btn.dataset.dir = isActive ? sortState.dir : '';
    const th = btn.closest('th');
    // Only the sorted column carries aria-sort
    if (isActive) th.setAttribute('aria-sort', sortState.dir === 'asc' ? 'ascending' : 'descending');
    else th.removeAttribute('aria-sort');
  });
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

function sortRows() {
  const tbody  = document.getElementById('project-tbody');
  const factor = sortState.dir === 'asc' ? 1 : -1;
  const col    = sortState.col;

  const rows = [...tbody.rows].sort((rowA, rowB) => {
    const a = rowData.get(rowA)[col];
    const b = rowData.get(rowB)[col];
    // Rows without a date stay at the bottom in both directions
    if (a === null || b === null) return (a === null) - (b === null);
    return factor * (col === 'name' ? collator.compare(a, b) : a - b);
  });

  tbody.append(...rows);
}

// ─────────────────────────────────────────────────────────────
//  Search & filter
// ─────────────────────────────────────────────────────────────

function buildTagFilters(projects) {
  const container = document.getElementById('tag-filters');
  if (!container) return;

  const allTags = [...new Set(
    projects.flatMap(p => (p.tags || []).map(t => t.toLowerCase()))
  )].sort();

  if (!allTags.length) return;

  allTags.forEach(tag => {
    const btn = document.createElement('button');
    btn.className = 'tag-filter';
    btn.textContent = tag;
    btn.dataset.tag = tag;
    btn.setAttribute('type', 'button');
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', () => {
      setTagActive(btn, !btn.classList.contains('active'));
      applyFilters({ history: 'push' });
    });
    container.appendChild(btn);
  });
}

function setTagActive(btn, active) {
  btn.classList.toggle('active', active);
  btn.setAttribute('aria-pressed', String(active));
}

/**
 * Applies the current search text and tag chips to the table.
 * history: 'push' adds a Back-button step, 'replace' updates the URL in place,
 * null leaves the URL alone.
 */
function applyFilters({ history: mode = null } = {}) {
  const input      = document.getElementById('search-input');
  const noResults  = document.getElementById('no-results');
  const noResTerm  = document.getElementById('no-results-term');
  const countBar   = document.getElementById('count-bar');
  const countText  = document.getElementById('count-text');
  const resetBtn   = document.getElementById('count-reset');

  const query      = input.value.trim();
  const terms      = normalise(query).split(' ').filter(Boolean);
  const activeTags = [...document.querySelectorAll('.tag-filter.active')].map(b => b.dataset.tag);
  const isFiltered = terms.length || activeTags.length;

  const rows  = [...document.getElementById('project-tbody').rows];
  const total = rows.length;
  let visible = 0;

  rows.forEach(row => {
    const { search, tags } = rowData.get(row);
    const show = terms.every(t => search.includes(t)) && activeTags.every(t => tags.includes(t));
    row.hidden = !show;
    if (show) visible++;
  });

  // Count bar
  if (countBar && countText) {
    countBar.hidden = false;
    countText.textContent = isFiltered
      ? `${visible} of ${total} cheatsheet${total !== 1 ? 's' : ''}`
      : `${total} cheatsheet${total !== 1 ? 's' : ''}`;
    // The × already clears a search, so this is only needed for tags
    if (resetBtn) resetBtn.hidden = !activeTags.length;
  }

  // No-results
  if (noResults) {
    noResults.hidden = visible > 0;
    if (noResTerm) {
      const parts = [];
      if (query)             parts.push(`"${query}"`);
      if (activeTags.length) parts.push(activeTags.map(t => `#${t}`).join(' '));
      noResTerm.textContent = parts.join(' + ');
    }
  }

  if (mode) syncUrl(query, activeTags, mode);
}

function syncUrl(query, activeTags, mode) {
  const params = new URLSearchParams();
  if (query)             params.set('q', query);
  if (activeTags.length) params.set('tags', activeTags.join(','));
  const url = params.toString() ? `${location.pathname}?${params}` : location.pathname;
  history[mode === 'push' ? 'pushState' : 'replaceState'](null, '', url);
}

/** Makes the controls match the URL exactly, including clearing what isn't in it. */
function restoreFromUrl() {
  const params = new URLSearchParams(location.search);
  const tags   = (params.get('tags') || '').split(',');

  document.getElementById('search-input').value = params.get('q') || '';
  document.querySelectorAll('.tag-filter').forEach(btn => {
    setTagActive(btn, tags.includes(btn.dataset.tag));
  });

  applyFilters();
}

function initSearch() {
  const input    = document.getElementById('search-input');
  const clearBtn = document.getElementById('search-clear');
  const resetBtn = document.getElementById('count-reset');

  // Typing updates the URL in place; otherwise every keystroke becomes a Back step
  const clearSearch = () => { input.value = ''; applyFilters({ history: 'replace' }); };

  input.addEventListener('input', () => applyFilters({ history: 'replace' }));
  input.addEventListener('keydown', e => {
    if (e.key === 'Escape') { clearSearch(); input.blur(); }
  });
  clearBtn.addEventListener('click', () => { clearSearch(); input.focus(); });
  resetBtn.addEventListener('click', () => {
    input.value = '';
    document.querySelectorAll('.tag-filter.active').forEach(b => setTagActive(b, false));
    applyFilters({ history: 'push' });
    input.focus();   // the button hides itself, so don't leave focus on it
  });
  window.addEventListener('popstate', restoreFromUrl);

  // "/" jumps to the search box, unless the visitor is already typing somewhere
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    e.preventDefault();
    input.focus();
    input.select();
  });
}

// ─────────────────────────────────────────────────────────────
//  Theme
// ─────────────────────────────────────────────────────────────

/** Named for the hub because every site on nilayb12.github.io shares one localStorage. */
const THEME_KEY = 'hub-color-scheme';

function initTheme() {
  const meta       = document.querySelector('meta[name="color-scheme"]');
  const systemDark = matchMedia('(prefers-color-scheme: dark)');

  document.getElementById('theme-toggle').addEventListener('click', () => {
    const system  = systemDark.matches ? 'dark' : 'light';
    const current = meta.content === 'light dark' ? system : meta.content;
    const target  = current === 'dark' ? 'light' : 'dark';

    // Choosing what the system already uses means "follow the system again"
    const pinned = target !== system;
    meta.content = pinned ? target : 'light dark';
    try {
      if (pinned) localStorage.setItem(THEME_KEY, target);
      else        localStorage.removeItem(THEME_KEY);
    } catch (_) { /* storage blocked: the theme lasts until the page is closed */ }
  });

  // Keep other open tabs in step (key is null when storage is cleared)
  window.addEventListener('storage', e => {
    if (e.key === THEME_KEY || e.key === null) meta.content = e.newValue ?? 'light dark';
  });
}

// ─────────────────────────────────────────────────────────────
//  Bootstrap
// ─────────────────────────────────────────────────────────────

async function loadProjects() {
  const tbody   = document.getElementById('project-tbody');
  const tableWrap = document.getElementById('table-wrap');

  try {
    const res = await fetch('./projects.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const data = await res.json();
    const { projects } = validatePayload(data);

    tbody.innerHTML = '';

    if (!projects.length) {
      // Nothing to search; replace the whole table with an empty state
      document.querySelector('.controls').hidden = true;
      tableWrap.outerHTML = `
        <div class="empty-state" role="status" aria-label="No cheatsheets yet">
          <svg class="empty-illustration" viewBox="0 0 200 140" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <rect x="30" y="20" width="140" height="100" rx="8" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.15"/>
            <rect x="44" y="36" width="56" height="7" rx="3" fill="currentColor" opacity="0.25"/>
            <rect x="44" y="50" width="90" height="5" rx="2.5" fill="currentColor" opacity="0.13"/>
            <rect x="44" y="62" width="72" height="5" rx="2.5" fill="currentColor" opacity="0.10"/>
            <rect x="44" y="80" width="28" height="22" rx="4" fill="currentColor" opacity="0.08"/>
            <rect x="78" y="80" width="28" height="22" rx="4" fill="currentColor" opacity="0.08"/>
            <g style="color: var(--accent)">
              <circle cx="155" cy="110" r="22" fill="currentColor" opacity="0.12"/>
              <circle cx="155" cy="110" r="22" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.3"/>
              <line x1="155" y1="102" x2="155" y2="118" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
              <line x1="147" y1="110" x2="163" y2="110" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
            </g>
          </svg>
          <p class="empty-title">No cheatsheets yet</p>
          <p class="empty-hint">Add entries to <code>projects.json</code> to see them here.</p>
        </div>`;
      return;
    }

    projects.forEach(p => tbody.appendChild(renderRow(p)));
    buildTagFilters(projects);
    initSort();
    initSearch();
    restoreFromUrl();

  } catch (err) {
    console.error('Failed to load projects.json:', err);
    tbody.innerHTML = `<tr><td colspan="6" class="state-msg">
      Could not load projects.json — check the console for details.<br>
      <span style="font-size:11px">${esc(err.message)}</span>
    </td></tr>`;
  }
}

initTheme();
loadProjects();
