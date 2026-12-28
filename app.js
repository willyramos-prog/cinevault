import {
  GENRES,
  PLATFORMS,
  STATUS_LABELS,
  TYPE_LABELS,
  generatePosterDataUri,
} from './data.js';
import {
  WatchlistStore,
  getProgressPercent,
  getSavedTheme,
  saveTheme,
} from './store.js';

const store = new WatchlistStore();

const filters = {
  search: '',
  status: 'all',
  type: 'all',
  genre: 'all',
  platform: 'all',
  sort: 'updated',
};

let activeDetailId = null;
let confirmAction = null;

// DOM references
const els = {
  themeColorMeta: document.getElementById('theme-color-meta'),
  searchInput: document.getElementById('search-input'),
  cardsGrid: document.getElementById('cards-grid'),
  emptyState: document.getElementById('empty-state'),
  resultsSummary: document.getElementById('results-summary'),
  btnClearFilters: document.getElementById('btn-clear-filters'),
  btnResetDemo: document.getElementById('btn-reset-demo'),
  btnEmptyReset: document.getElementById('btn-empty-reset'),
  btnEmptyAdd: document.getElementById('btn-empty-add'),
  btnAdd: document.getElementById('btn-add'),
  btnMobileAdd: document.getElementById('btn-mobile-add'),
  btnMobileFavFilter: document.getElementById('btn-mobile-fav-filter'),
  btnTheme: document.getElementById('btn-theme'),
  themeIcon: document.getElementById('theme-icon'),
  btnExport: document.getElementById('btn-export'),
  btnImport: document.getElementById('btn-import'),
  importFileInput: document.getElementById('import-file-input'),
  filterGenre: document.getElementById('filter-genre'),
  filterPlatform: document.getElementById('filter-platform'),
  sortSelect: document.getElementById('sort-select'),
  statTotal: document.getElementById('stat-total'),
  statWatching: document.getElementById('stat-watching'),
  statPending: document.getElementById('stat-pending'),
  statWatched: document.getElementById('stat-watched'),
  statEpisodes: document.getElementById('stat-episodes'),
  statRating: document.getElementById('stat-rating'),
  // Detail modal
  detailDialog: document.getElementById('detail-dialog'),
  detailPoster: document.getElementById('detail-poster'),
  detailFavBtn: document.getElementById('detail-fav-btn'),
  detailBadges: document.getElementById('detail-badges'),
  detailTitle: document.getElementById('detail-title'),
  detailMeta: document.getElementById('detail-meta'),
  detailSynopsis: document.getElementById('detail-synopsis'),
  detailStatusPills: document.getElementById('detail-status-pills'),
  detailProgressBlock: document.getElementById('detail-progress-block'),
  detailProgressLabel: document.getElementById('detail-progress-label'),
  detailProgressFill: document.getElementById('detail-progress-fill'),
  detailEpMinus: document.getElementById('detail-ep-minus'),
  detailEpPlus: document.getElementById('detail-ep-plus'),
  detailEpComplete: document.getElementById('detail-ep-complete'),
  detailStars: document.getElementById('detail-stars'),
  detailNotes: document.getElementById('detail-notes'),
  detailSaveNotes: document.getElementById('detail-save-notes'),
  detailEditBtn: document.getElementById('detail-edit-btn'),
  detailDeleteBtn: document.getElementById('detail-delete-btn'),
  // Form modal
  formDialog: document.getElementById('form-dialog'),
  formDialogTitle: document.getElementById('form-dialog-title'),
  itemForm: document.getElementById('item-form'),
  fieldId: document.getElementById('field-id'),
  fieldTitle: document.getElementById('field-title'),
  fieldType: document.getElementById('field-type'),
  fieldStatus: document.getElementById('field-status'),
  fieldYear: document.getElementById('field-year'),
  fieldGenre: document.getElementById('field-genre'),
  fieldPlatform: document.getElementById('field-platform'),
  fieldCreator: document.getElementById('field-creator'),
  fieldRuntime: document.getElementById('field-runtime'),
  fieldRating: document.getElementById('field-rating'),
  fieldTotalSeasons: document.getElementById('field-total-seasons'),
  fieldEpsPerSeason: document.getElementById('field-eps-per-season'),
  fieldTotalEpisodes: document.getElementById('field-total-episodes'),
  fieldWatchedEpisodes: document.getElementById('field-watched-episodes'),
  fieldPosterUrl: document.getElementById('field-poster-url'),
  fieldSynopsis: document.getElementById('field-synopsis'),
  fieldNotes: document.getElementById('field-notes'),
  fieldFavorite: document.getElementById('field-favorite'),
  movieOnlyFields: document.getElementById('movie-only-fields'),
  seriesOnlyFields: document.getElementById('series-only-fields'),
  // Confirm modal
  confirmDialog: document.getElementById('confirm-dialog'),
  confirmTitle: document.getElementById('confirm-title'),
  confirmMessage: document.getElementById('confirm-message'),
  confirmAcceptBtn: document.getElementById('confirm-accept-btn'),
  // Toast
  toastContainer: document.getElementById('toast-container'),
};

function getPosterSrc(item) {
  return item.posterUrl || generatePosterDataUri(item);
}

function attachPosterFallback(img, item) {
  img.src = getPosterSrc(item);
  img.alt = `Póster de ${item.title}`;
  img.onerror = () => {
    img.onerror = null;
    img.src = generatePosterDataUri(item);
  };
}

function showToast(message, actionLabel = '', onAction = null) {
  const toast = document.createElement('div');
  toast.className = 'toast';

  const text = document.createElement('span');
  text.textContent = message;
  toast.appendChild(text);

  if (actionLabel && typeof onAction === 'function') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast__action';
    btn.textContent = actionLabel;
    btn.addEventListener('click', () => {
      onAction();
      toast.remove();
    });
    toast.appendChild(btn);
  }

  els.toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 4200);
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  saveTheme(theme);
  if (els.themeColorMeta) {
    els.themeColorMeta.setAttribute('content', theme === 'dark' ? '#0a0c12' : '#f5f4ef');
  }
  els.themeIcon.innerHTML =
    theme === 'dark'
      ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>'
      : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
}

function populateSelects() {
  for (const genre of GENRES) {
    els.filterGenre.add(new Option(genre, genre));
    els.fieldGenre.add(new Option(genre, genre));
  }
  for (const platform of PLATFORMS) {
    els.filterPlatform.add(new Option(platform, platform));
    els.fieldPlatform.add(new Option(platform, platform));
  }
}

function syncStatusNavUI() {
  document.querySelectorAll('.tab').forEach((tab) => {
    const active = tab.dataset.status === filters.status;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
  });

  document.querySelectorAll('[data-nav-status]').forEach((btn) => {
    const active = btn.dataset.navStatus === filters.status;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-current', active ? 'page' : 'false');
  });

  const isFav = filters.status === 'favorites';
  els.btnMobileFavFilter.classList.toggle('is-active', isFav);
  els.btnMobileFavFilter.setAttribute('aria-pressed', String(isFav));
}

function setStatusFilter(status) {
  filters.status = status;
  syncStatusNavUI();
  renderList();
}

function hasActiveFilters() {
  return (
    filters.search.trim() !== '' ||
    filters.status !== 'all' ||
    filters.type !== 'all' ||
    filters.genre !== 'all' ||
    filters.platform !== 'all'
  );
}

function getFilteredItems() {
  const query = filters.search.trim().toLowerCase();
  const list = store.getAll().filter((item) => {
    if (filters.status === 'favorites' && !item.favorite) return false;
    if (
      filters.status !== 'all' &&
      filters.status !== 'favorites' &&
      item.status !== filters.status
    ) {
      return false;
    }
    if (filters.type !== 'all' && item.type !== filters.type) return false;
    if (filters.genre !== 'all' && item.genre !== filters.genre) return false;
    if (filters.platform !== 'all' && item.platform !== filters.platform) return false;

    if (query) {
      const haystack = [
        item.title,
        item.creator,
        item.genre,
        item.platform,
        item.synopsis,
        item.notes,
        String(item.year),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const sorted = [...list];
  switch (filters.sort) {
    case 'rating':
      sorted.sort((a, b) => b.rating - a.rating || b.updatedAt - a.updatedAt);
      break;
    case 'title':
      sorted.sort((a, b) => a.title.localeCompare(b.title, 'es'));
      break;
    case 'year':
      sorted.sort((a, b) => b.year - a.year || a.title.localeCompare(b.title, 'es'));
      break;
    case 'progress':
      sorted.sort((a, b) => getProgressPercent(b) - getProgressPercent(a));
      break;
    case 'updated':
    default:
      sorted.sort((a, b) => b.updatedAt - a.updatedAt);
      break;
  }
  return sorted;
}

function renderStats() {
  const stats = store.getStats();
  els.statTotal.textContent = String(stats.total);
  els.statWatching.textContent = String(stats.watching);
  els.statPending.textContent = String(stats.pending);
  els.statWatched.textContent = String(stats.watched);
  els.statEpisodes.textContent = String(stats.episodesWatched);
  els.statRating.textContent = stats.avgRating === '—' ? '—' : `★ ${stats.avgRating}`;

  const counts = {
    all: stats.total,
    watching: stats.watching,
    pending: stats.pending,
    watched: stats.watched,
    favorites: stats.favorites,
  };
  document.querySelectorAll('[data-count]').forEach((badge) => {
    const key = badge.getAttribute('data-count');
    if (key in counts) badge.textContent = String(counts[key]);
  });
}

function createCardElement(item) {
  const article = document.createElement('article');
  article.className = 'card';
  article.dataset.id = item.id;

  // Media section
  const media = document.createElement('div');
  media.className = 'card__media';
  media.addEventListener('click', () => openDetail(item.id));

  const img = document.createElement('img');
  img.className = 'card__poster';
  img.loading = 'lazy';
  attachPosterFallback(img, item);
  media.appendChild(img);

  const overlay = document.createElement('div');
  overlay.className = 'card__top-overlay';

  const badges = document.createElement('div');
  badges.className = 'card__badges';

  const statusBadge = document.createElement('span');
  statusBadge.className = `badge badge--status-${item.status}`;
  statusBadge.textContent = STATUS_LABELS[item.status];
  badges.appendChild(statusBadge);

  const platformBadge = document.createElement('span');
  platformBadge.className = 'badge badge--platform';
  platformBadge.textContent = item.platform;
  badges.appendChild(platformBadge);

  const favBtn = document.createElement('button');
  favBtn.type = 'button';
  favBtn.className = `fav-btn${item.favorite ? ' is-fav' : ''}`;
  favBtn.setAttribute('aria-label', item.favorite ? 'Quitar de favoritos' : 'Añadir a favoritos');
  favBtn.setAttribute('aria-pressed', String(item.favorite));
  favBtn.textContent = item.favorite ? '♥' : '♡';
  favBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const updated = store.toggleFavorite(item.id);
    if (updated) {
      showToast(
        updated.favorite
          ? `"${updated.title}" en favoritos`
          : `"${updated.title}" quitada de favoritos`
      );
    }
  });

  overlay.append(badges, favBtn);
  media.appendChild(overlay);

  // Body section
  const body = document.createElement('div');
  body.className = 'card__body';

  const header = document.createElement('div');
  header.className = 'card__header';

  const title = document.createElement('h3');
  title.className = 'card__title';
  title.textContent = item.title;
  title.addEventListener('click', () => openDetail(item.id));
  header.appendChild(title);

  if (item.rating > 0) {
    const rating = document.createElement('span');
    rating.className = 'card__rating';
    rating.textContent = `★ ${item.rating}`;
    header.appendChild(rating);
  }

  const meta = document.createElement('p');
  meta.className = 'card__meta';
  const metaParts = [item.platform, String(item.year)];
  if (item.type === 'movie' && item.runtime) metaParts.push(item.runtime);
  else metaParts.push(item.genre);
  meta.textContent = metaParts.join(' · ');

  body.append(header, meta);

  // Progress bar for series
  if (item.type === 'series') {
    const pct = getProgressPercent(item);
    const progress = document.createElement('div');
    progress.className = 'card__progress';

    const row = document.createElement('div');
    row.className = 'card__progress-row';

    const epText = document.createElement('span');
    epText.textContent =
      item.watchedEpisodes > 0
        ? `T${item.currentSeason} · Ep ${item.currentEpisode} (${item.watchedEpisodes}/${item.totalEpisodes})`
        : `${item.totalSeasons}T · ${item.totalEpisodes} eps`;

    const pctText = document.createElement('span');
    pctText.textContent = `${pct}%`;

    row.append(epText, pctText);

    const track = document.createElement('div');
    track.className = 'progress-track';
    const fill = document.createElement('div');
    fill.className = 'progress-fill';
    fill.style.width = `${pct}%`;
    track.appendChild(fill);

    progress.append(row, track);
    body.appendChild(progress);
  }

  // Footer quick actions
  const actions = document.createElement('div');
  actions.className = 'card__actions';

  const quickBtn = document.createElement('button');
  quickBtn.type = 'button';

  if (item.type === 'series' && item.status !== 'watched') {
    quickBtn.className = 'quick-action quick-action--accent';
    quickBtn.textContent = '+1 Ep';
    quickBtn.addEventListener('click', () => {
      const updated = store.incrementEpisode(item.id, 1);
      if (updated) {
        showToast(
          updated.status === 'watched'
            ? `¡Serie completada! "${updated.title}"`
            : `${updated.title}: ${updated.watchedEpisodes}/${updated.totalEpisodes} eps`
        );
      }
    });
  } else if (item.status === 'pending') {
    quickBtn.className = 'quick-action quick-action--accent';
    quickBtn.textContent = 'Empezar';
    quickBtn.addEventListener('click', () => {
      store.setStatus(item.id, 'watching');
      showToast(`"${item.title}" movida a Viendo`);
    });
  } else if (item.status === 'watching') {
    quickBtn.className = 'quick-action';
    quickBtn.textContent = 'Marcar vista';
    quickBtn.addEventListener('click', () => {
      store.setStatus(item.id, 'watched');
      showToast(`"${item.title}" marcada como Vista`);
    });
  } else {
    quickBtn.className = 'quick-action';
    quickBtn.textContent = 'Ver ficha';
    quickBtn.addEventListener('click', () => openDetail(item.id));
  }

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'card__icon-btn';
  editBtn.title = 'Editar';
  editBtn.setAttribute('aria-label', `Editar ${item.title}`);
  editBtn.innerHTML =
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  editBtn.addEventListener('click', () => openForm(item));

  actions.append(quickBtn, editBtn);
  body.appendChild(actions);

  article.append(media, body);
  return article;
}

function renderList() {
  renderStats();

  const items = getFilteredItems();
  const total = store.getAll().length;

  els.resultsSummary.textContent =
    items.length === total
      ? `${total} ${total === 1 ? 'título' : 'títulos'}`
      : `${items.length} de ${total} títulos`;
  els.btnClearFilters.hidden = !hasActiveFilters();

  els.cardsGrid.replaceChildren();
  if (items.length === 0) {
    els.cardsGrid.hidden = true;
    els.emptyState.hidden = false;
  } else {
    els.cardsGrid.hidden = false;
    els.emptyState.hidden = true;
    const frag = document.createDocumentFragment();
    for (const item of items) {
      frag.appendChild(createCardElement(item));
    }
    els.cardsGrid.appendChild(frag);
  }

  if (activeDetailId && els.detailDialog.open) {
    const current = store.getById(activeDetailId);
    if (current) {
      renderDetailContent(current);
    } else {
      els.detailDialog.close();
    }
  }
}

function renderDetailContent(item) {
  attachPosterFallback(els.detailPoster, item);
  els.detailFavBtn.textContent = item.favorite ? '♥ En favoritos' : '♡ Favorito';
  els.detailFavBtn.classList.toggle('btn--primary', item.favorite);
  els.detailFavBtn.classList.toggle('btn--secondary', !item.favorite);

  els.detailBadges.replaceChildren();
  const statusBadge = document.createElement('span');
  statusBadge.className = `badge badge--status-${item.status}`;
  statusBadge.textContent = STATUS_LABELS[item.status];
  const typeBadge = document.createElement('span');
  typeBadge.className = 'badge badge--platform';
  typeBadge.textContent = TYPE_LABELS[item.type];
  const platBadge = document.createElement('span');
  platBadge.className = 'badge badge--platform';
  platBadge.textContent = item.platform;
  els.detailBadges.append(statusBadge, typeBadge, platBadge);

  els.detailTitle.textContent = item.title;

  const metaParts = [String(item.year), item.genre];
  if (item.creator) metaParts.push(item.creator);
  if (item.type === 'movie' && item.runtime) metaParts.push(item.runtime);
  if (item.type === 'series') metaParts.push(`${item.totalSeasons} temp.`);
  els.detailMeta.textContent = metaParts.join(' · ');

  els.detailSynopsis.textContent = item.synopsis || 'Sin sinopsis añadida todavía.';

  els.detailStatusPills.querySelectorAll('[data-detail-status]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.detailStatus === item.status);
  });

  if (item.type === 'series') {
    els.detailProgressBlock.hidden = false;
    const pct = getProgressPercent(item);
    els.detailProgressLabel.textContent = `T${item.currentSeason} · Ep ${item.currentEpisode} (${item.watchedEpisodes}/${item.totalEpisodes} · ${pct}%)`;
    els.detailProgressFill.style.width = `${pct}%`;
    els.detailEpMinus.disabled = item.watchedEpisodes <= 0;
    els.detailEpPlus.disabled = item.watchedEpisodes >= item.totalEpisodes;
    els.detailEpComplete.disabled = item.watchedEpisodes >= item.totalEpisodes;
  } else {
    els.detailProgressBlock.hidden = true;
  }

  // Stars picker
  els.detailStars.replaceChildren();
  for (let i = 1; i <= 5; i += 1) {
    const starBtn = document.createElement('button');
    starBtn.type = 'button';
    starBtn.className = `star-btn${i <= item.rating ? ' is-filled' : ''}`;
    starBtn.setAttribute('role', 'radio');
    starBtn.setAttribute('aria-checked', String(i === item.rating));
    starBtn.setAttribute('aria-label', `${i} de 5 estrellas`);
    starBtn.textContent = '★';
    starBtn.addEventListener('click', () => {
      const nextRating = item.rating === i ? 0 : i;
      store.update(item.id, { rating: nextRating });
      showToast(nextRating ? `Valoración: ${nextRating}/5` : 'Valoración eliminada');
    });
    els.detailStars.appendChild(starBtn);
  }
  const starText = document.createElement('span');
  starText.className = 'star-label';
  starText.textContent = item.rating ? `${item.rating} / 5` : 'Sin valorar';
  els.detailStars.appendChild(starText);

  if (document.activeElement !== els.detailNotes) {
    els.detailNotes.value = item.notes || '';
  }
}

function openDetail(id) {
  const item = store.getById(id);
  if (!item) return;
  activeDetailId = id;
  renderDetailContent(item);
  els.detailDialog.showModal();
}

function syncFormTypeFields() {
  const isSeries = els.fieldType.value === 'series';
  els.seriesOnlyFields.hidden = !isSeries;
  els.movieOnlyFields.hidden = isSeries;
}

function openForm(item = null) {
  els.itemForm.reset();
  if (item) {
    els.formDialogTitle.textContent = 'Editar título';
    els.fieldId.value = item.id;
    els.fieldTitle.value = item.title;
    els.fieldType.value = item.type;
    els.fieldStatus.value = item.status;
    els.fieldYear.value = String(item.year);
    els.fieldGenre.value = GENRES.includes(item.genre) ? item.genre : GENRES[0];
    els.fieldPlatform.value = PLATFORMS.includes(item.platform) ? item.platform : PLATFORMS[0];
    els.fieldCreator.value = item.creator;
    els.fieldRuntime.value = item.runtime;
    els.fieldRating.value = String(item.rating);
    els.fieldTotalSeasons.value = String(item.totalSeasons || 1);
    els.fieldEpsPerSeason.value = String(item.episodesPerSeason || 10);
    els.fieldTotalEpisodes.value = String(item.totalEpisodes || 10);
    els.fieldWatchedEpisodes.value = String(item.watchedEpisodes || 0);
    els.fieldPosterUrl.value = item.posterUrl || '';
    els.fieldSynopsis.value = item.synopsis || '';
    els.fieldNotes.value = item.notes || '';
    els.fieldFavorite.checked = item.favorite;
  } else {
    els.formDialogTitle.textContent = 'Añadir película o serie';
    els.fieldId.value = '';
    els.fieldType.value = filters.type === 'series' ? 'series' : 'movie';
    els.fieldStatus.value =
      filters.status === 'watching' || filters.status === 'watched' ? filters.status : 'pending';
    els.fieldYear.value = String(new Date().getFullYear());
    els.fieldGenre.value = GENRES[0];
    els.fieldPlatform.value = PLATFORMS[0];
    els.fieldRating.value = '0';
    els.fieldTotalSeasons.value = '1';
    els.fieldEpsPerSeason.value = '10';
    els.fieldTotalEpisodes.value = '10';
    els.fieldWatchedEpisodes.value = '0';
  }
  syncFormTypeFields();
  els.formDialog.showModal();
  if (window.innerWidth > 720) {
    els.fieldTitle.focus();
  }
}

function openConfirm(title, message, onAccept) {
  els.confirmTitle.textContent = title;
  els.confirmMessage.textContent = message;
  confirmAction = onAccept;
  els.confirmDialog.showModal();
}

function clearAllFilters() {
  filters.search = '';
  filters.status = 'all';
  filters.type = 'all';
  filters.genre = 'all';
  filters.platform = 'all';

  els.searchInput.value = '';
  els.filterGenre.value = 'all';
  els.filterPlatform.value = 'all';

  syncStatusNavUI();
  document.querySelectorAll('.segmented__btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.type === 'all');
  });

  renderList();
}

function setupBackdropLightDismiss(dialog) {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // Ignore registration errors in restricted contexts
      });
    });
  }
}

function bindEvents() {
  [els.detailDialog, els.formDialog, els.confirmDialog].forEach(setupBackdropLightDismiss);
  document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      btn.closest('dialog')?.close();
    });
  });

  // Search
  els.searchInput.addEventListener('input', (e) => {
    filters.search = e.target.value;
    renderList();
  });

  // Desktop status tabs
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => setStatusFilter(tab.dataset.status));
  });

  // Mobile bottom navigation
  document.querySelectorAll('[data-nav-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setStatusFilter(btn.dataset.navStatus);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  // Mobile favorites chip
  els.btnMobileFavFilter.addEventListener('click', () => {
    setStatusFilter(filters.status === 'favorites' ? 'all' : 'favorites');
  });

  // Type segmented control
  document.querySelectorAll('.segmented__btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      filters.type = btn.dataset.type;
      document.querySelectorAll('.segmented__btn').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
      renderList();
    });
  });

  // Dropdowns
  els.filterGenre.addEventListener('change', (e) => {
    filters.genre = e.target.value;
    renderList();
  });
  els.filterPlatform.addEventListener('change', (e) => {
    filters.platform = e.target.value;
    renderList();
  });
  els.sortSelect.addEventListener('change', (e) => {
    filters.sort = e.target.value;
    renderList();
  });

  els.btnClearFilters.addEventListener('click', clearAllFilters);
  els.btnEmptyReset.addEventListener('click', clearAllFilters);

  // Add buttons
  els.btnAdd.addEventListener('click', () => openForm(null));
  els.btnMobileAdd.addEventListener('click', () => openForm(null));
  els.btnEmptyAdd.addEventListener('click', () => openForm(null));

  // Theme toggle
  els.btnTheme.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  });

  // Export JSON
  els.btnExport.addEventListener('click', () => {
    const blob = new Blob([store.exportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cinevault-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Copia de seguridad JSON descargada');
  });

  // Import JSON
  els.btnImport.addEventListener('click', () => els.importFileInput.click());
  els.importFileInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const count = store.importJson(text);
      showToast(`Se importaron ${count} títulos`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo importar el archivo JSON');
    } finally {
      els.importFileInput.value = '';
    }
  });

  // Reset demo catalog
  els.btnResetDemo.addEventListener('click', () => {
    openConfirm(
      'Restaurar catálogo de ejemplo',
      'Esto reemplazará tu lista actual por los 12 títulos de demostración iniciales. ¿Quieres continuar?',
      () => {
        store.resetDemo();
        clearAllFilters();
        showToast('Catálogo restaurado');
      }
    );
  });

  // Detail modal interactions
  els.detailFavBtn.addEventListener('click', () => {
    if (!activeDetailId) return;
    store.toggleFavorite(activeDetailId);
  });

  els.detailStatusPills.querySelectorAll('[data-detail-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!activeDetailId) return;
      store.setStatus(activeDetailId, btn.dataset.detailStatus);
    });
  });

  els.detailEpMinus.addEventListener('click', () => {
    if (activeDetailId) store.incrementEpisode(activeDetailId, -1);
  });
  els.detailEpPlus.addEventListener('click', () => {
    if (activeDetailId) store.incrementEpisode(activeDetailId, 1);
  });
  els.detailEpComplete.addEventListener('click', () => {
    if (!activeDetailId) return;
    store.setStatus(activeDetailId, 'watched');
    showToast('Serie marcada como completada');
  });

  els.detailSaveNotes.addEventListener('click', () => {
    if (!activeDetailId) return;
    store.update(activeDetailId, { notes: els.detailNotes.value });
    showToast('Notas guardadas');
  });

  els.detailEditBtn.addEventListener('click', () => {
    const item = activeDetailId ? store.getById(activeDetailId) : null;
    if (!item) return;
    els.detailDialog.close();
    openForm(item);
  });

  els.detailDeleteBtn.addEventListener('click', () => {
    const item = activeDetailId ? store.getById(activeDetailId) : null;
    if (!item) return;
    openConfirm(
      'Eliminar título',
      `¿Seguro que quieres eliminar "${item.title}" de tu biblioteca?`,
      () => {
        els.detailDialog.close();
        const removed = store.remove(item.id);
        if (removed) {
          showToast(`"${removed.title}" eliminada`, 'Deshacer', () => {
            store.undoDelete();
            showToast(`"${removed.title}" restaurada`);
          });
        }
      }
    );
  });

  // Form modal events
  els.fieldType.addEventListener('change', syncFormTypeFields);

  const autoCalcEpisodes = () => {
    const seasons = Math.max(1, Number.parseInt(els.fieldTotalSeasons.value, 10) || 1);
    const eps = Math.max(1, Number.parseInt(els.fieldEpsPerSeason.value, 10) || 1);
    els.fieldTotalEpisodes.value = String(seasons * eps);
  };
  els.fieldTotalSeasons.addEventListener('change', autoCalcEpisodes);
  els.fieldEpsPerSeason.addEventListener('change', autoCalcEpisodes);

  els.itemForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const formData = new FormData(els.itemForm);
    const id = String(formData.get('id') || '').trim();
    const payload = {
      title: formData.get('title'),
      type: formData.get('type'),
      status: formData.get('status'),
      year: formData.get('year'),
      genre: formData.get('genre'),
      platform: formData.get('platform'),
      creator: formData.get('creator'),
      runtime: formData.get('runtime'),
      rating: formData.get('rating'),
      totalSeasons: formData.get('totalSeasons'),
      episodesPerSeason: formData.get('episodesPerSeason'),
      totalEpisodes: formData.get('totalEpisodes'),
      watchedEpisodes: formData.get('watchedEpisodes'),
      posterUrl: formData.get('posterUrl'),
      synopsis: formData.get('synopsis'),
      notes: formData.get('notes'),
      favorite: els.fieldFavorite.checked,
    };

    if (id) {
      const updated = store.update(id, payload);
      if (updated) showToast(`"${updated.title}" actualizada`);
    } else {
      const created = store.add(payload);
      showToast(`"${created.title}" añadida`);
    }
    els.formDialog.close();
  });

  // Confirm modal accept
  els.confirmAcceptBtn.addEventListener('click', () => {
    const fn = confirmAction;
    confirmAction = null;
    els.confirmDialog.close();
    if (typeof fn === 'function') fn();
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    const anyDialogOpen = els.detailDialog.open || els.formDialog.open || els.confirmDialog.open;

    if (e.key === '/' && !isTyping && !anyDialogOpen) {
      e.preventDefault();
      els.searchInput.focus();
    } else if (
      (e.key === 'n' || e.key === 'N') &&
      !isTyping &&
      !anyDialogOpen &&
      !e.metaKey &&
      !e.ctrlKey
    ) {
      e.preventDefault();
      openForm(null);
    }
  });
}

// Initialize app
applyTheme(getSavedTheme());
populateSelects();
bindEvents();
registerServiceWorker();
store.subscribe(renderList);
renderList();
