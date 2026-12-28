import { INITIAL_ITEMS } from './data.js';

const STORAGE_KEY = 'cinevault_items_v1';
const THEME_KEY = 'cinevault_theme_v1';

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function toInt(value, fallback = 0) {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
}

export function normalizeItem(raw) {
  const type = raw.type === 'series' ? 'series' : 'movie';
  const status = ['watching', 'pending', 'watched'].includes(raw.status)
    ? raw.status
    : 'pending';

  const totalSeasons = type === 'series' ? Math.max(1, toInt(raw.totalSeasons, 1)) : 0;
  const episodesPerSeason = type === 'series' ? Math.max(1, toInt(raw.episodesPerSeason, 10)) : 0;
  const totalEpisodes =
    type === 'series'
      ? Math.max(1, toInt(raw.totalEpisodes, totalSeasons * episodesPerSeason))
      : 0;

  let currentSeason = type === 'series' ? clamp(toInt(raw.currentSeason, 1), 1, totalSeasons) : 0;
  let currentEpisode =
    type === 'series' ? clamp(toInt(raw.currentEpisode, 0), 0, episodesPerSeason) : 0;
  let watchedEpisodes =
    type === 'series' ? clamp(toInt(raw.watchedEpisodes, 0), 0, totalEpisodes) : 0;

  if (type === 'series') {
    if (status === 'watched') {
      watchedEpisodes = totalEpisodes;
      currentSeason = totalSeasons;
      currentEpisode = episodesPerSeason;
    } else if (watchedEpisodes === 0 && (currentSeason > 1 || currentEpisode > 0)) {
      watchedEpisodes = clamp(
        (currentSeason - 1) * episodesPerSeason + currentEpisode,
        0,
        totalEpisodes
      );
    }
  }

  return {
    id:
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim()
        : `cv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: String(raw.title || 'Sin título').trim(),
    type,
    status,
    year: clamp(toInt(raw.year, new Date().getFullYear()), 1900, 2100),
    genre: String(raw.genre || 'Drama').trim(),
    platform: String(raw.platform || 'Cine / Otro').trim(),
    creator: String(raw.creator || '').trim(),
    runtime: type === 'movie' ? String(raw.runtime || '').trim() : '',
    totalSeasons,
    currentSeason,
    currentEpisode,
    episodesPerSeason,
    totalEpisodes,
    watchedEpisodes,
    rating: clamp(toInt(raw.rating, 0), 0, 5),
    favorite: Boolean(raw.favorite),
    posterUrl: sanitizePosterUrl(raw.posterUrl),
    synopsis: String(raw.synopsis || '').trim(),
    notes: String(raw.notes || '').trim(),
    updatedAt: Number.isFinite(Number(raw.updatedAt)) ? Number(raw.updatedAt) : Date.now(),
  };
}

function sanitizePosterUrl(url) {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return '';
  }
  return '';
}

export function getProgressPercent(item) {
  if (item.type === 'movie') {
    if (item.status === 'watched') return 100;
    if (item.status === 'watching') return 50;
    return 0;
  }
  if (!item.totalEpisodes) return 0;
  return Math.round((item.watchedEpisodes / item.totalEpisodes) * 100);
}

export class WatchlistStore {
  constructor() {
    this.items = this.load();
    this.lastDeleted = null;
    this.listeners = new Set();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    this.save();
    for (const fn of this.listeners) fn(this.items);
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return INITIAL_ITEMS.map(normalizeItem);
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map(normalizeItem);
      }
    } catch {
      // Fall back to initial catalog on malformed storage
    }
    return INITIAL_ITEMS.map(normalizeItem);
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }

  getAll() {
    return this.items;
  }

  getById(id) {
    return this.items.find((item) => item.id === id) || null;
  }

  add(data) {
    const item = normalizeItem({ ...data, id: '', updatedAt: Date.now() });
    this.items = [item, ...this.items];
    this.notify();
    return item;
  }

  update(id, patch) {
    let updated = null;
    this.items = this.items.map((item) => {
      if (item.id !== id) return item;
      updated = normalizeItem({ ...item, ...patch, id: item.id, updatedAt: Date.now() });
      return updated;
    });
    if (updated) this.notify();
    return updated;
  }

  remove(id) {
    const index = this.items.findIndex((item) => item.id === id);
    if (index === -1) return null;
    const removed = this.items[index];
    this.lastDeleted = { item: removed, index };
    this.items = this.items.filter((item) => item.id !== id);
    this.notify();
    return removed;
  }

  undoDelete() {
    if (!this.lastDeleted) return null;
    const { item, index } = this.lastDeleted;
    const next = [...this.items];
    next.splice(Math.min(index, next.length), 0, item);
    this.items = next;
    this.lastDeleted = null;
    this.notify();
    return item;
  }

  toggleFavorite(id) {
    const item = this.getById(id);
    if (!item) return null;
    return this.update(id, { favorite: !item.favorite });
  }

  setStatus(id, status) {
    const item = this.getById(id);
    if (!item) return null;
    const patch = { status };
    if (item.type === 'series') {
      if (status === 'watched') {
        patch.watchedEpisodes = item.totalEpisodes;
        patch.currentSeason = item.totalSeasons;
        patch.currentEpisode = item.episodesPerSeason;
      } else if (status === 'pending') {
        patch.watchedEpisodes = 0;
        patch.currentSeason = 1;
        patch.currentEpisode = 0;
      } else if (status === 'watching' && item.watchedEpisodes >= item.totalEpisodes) {
        patch.watchedEpisodes = Math.max(0, item.totalEpisodes - 1);
      }
    }
    return this.update(id, patch);
  }

  incrementEpisode(id, delta = 1) {
    const item = this.getById(id);
    if (!item || item.type !== 'series') return null;

    const nextWatched = clamp(item.watchedEpisodes + delta, 0, item.totalEpisodes);
    const epsPerSeason = Math.max(1, item.episodesPerSeason || 10);

    let nextSeason = 1;
    let nextEp = 0;
    if (nextWatched > 0) {
      nextSeason = Math.min(item.totalSeasons, Math.floor((nextWatched - 1) / epsPerSeason) + 1);
      nextEp = ((nextWatched - 1) % epsPerSeason) + 1;
    }

    let nextStatus = item.status;
    if (nextWatched >= item.totalEpisodes) {
      nextStatus = 'watched';
    } else if (nextWatched > 0) {
      nextStatus = 'watching';
    } else {
      nextStatus = 'pending';
    }

    return this.update(id, {
      watchedEpisodes: nextWatched,
      currentSeason: nextSeason,
      currentEpisode: nextEp,
      status: nextStatus,
    });
  }

  resetDemo() {
    this.items = INITIAL_ITEMS.map(normalizeItem);
    this.lastDeleted = null;
    this.notify();
  }

  exportJson() {
    return JSON.stringify(
      {
        app: 'CineVault',
        version: 1,
        exportedAt: new Date().toISOString(),
        items: this.items,
      },
      null,
      2
    );
  }

  importJson(jsonText) {
    const parsed = JSON.parse(jsonText);
    const list = Array.isArray(parsed) ? parsed : parsed?.items;
    if (!Array.isArray(list) || list.length === 0) {
      throw new Error('El archivo JSON no contiene títulos válidos.');
    }
    const normalized = list.map(normalizeItem);
    // Merge by id, incoming overwrites existing matching id
    const map = new Map(this.items.map((item) => [item.id, item]));
    for (const item of normalized) {
      map.set(item.id, item);
    }
    this.items = Array.from(map.values()).sort((a, b) => b.updatedAt - a.updatedAt);
    this.notify();
    return normalized.length;
  }

  getStats() {
    const total = this.items.length;
    const watching = this.items.filter((i) => i.status === 'watching').length;
    const pending = this.items.filter((i) => i.status === 'pending').length;
    const watched = this.items.filter((i) => i.status === 'watched').length;
    const favorites = this.items.filter((i) => i.favorite).length;
    const episodesWatched = this.items.reduce(
      (sum, i) => sum + (i.type === 'series' ? i.watchedEpisodes : 0),
      0
    );
    const rated = this.items.filter((i) => i.rating > 0);
    const avgRating = rated.length
      ? (rated.reduce((sum, i) => sum + i.rating, 0) / rated.length).toFixed(1)
      : '—';

    return {
      total,
      watching,
      pending,
      watched,
      favorites,
      episodesWatched,
      avgRating,
    };
  }
}

export function getSavedTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore
  }
  return 'dark';
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}
