export const GENRES = [
  'Ciencia ficción',
  'Drama',
  'Thriller',
  'Acción',
  'Comedia',
  'Animación',
  'Fantasía',
  'Crimen',
  'Histórico',
  'Terror',
  'Documental',
];

export const PLATFORMS = [
  'Netflix',
  'Max',
  'Apple TV+',
  'Disney+',
  'Prime Video',
  'Filmin',
  'Cine / Otro',
];

export const STATUS_LABELS = {
  watching: 'Viendo',
  pending: 'Pendiente',
  watched: 'Vista',
};

export const TYPE_LABELS = {
  movie: 'Película',
  series: 'Serie',
};

const GENRE_PALETTES = {
  'Ciencia ficción': ['#0f172a', '#1d4ed8', '#38bdf8'],
  Drama: ['#1c1917', '#7c2d12', '#f59e0b'],
  Thriller: ['#09090b', '#3f3f46', '#e11d48'],
  Acción: ['#18181b', '#991b1b', '#fb923c'],
  Comedia: ['#1e1b4b', '#6d28d9', '#f472b6'],
  Animación: ['#172554', '#7e22ce', '#22d3ee'],
  Fantasía: ['#1e1b4b', '#0f766e', '#a78bfa'],
  Crimen: ['#111827', '#374151', '#facc15'],
  Histórico: ['#1c1917', '#57534e', '#d97706'],
  Terror: ['#09090b', '#450a0a', '#dc2626'],
  Documental: ['#052e16', '#047857', '#6ee7b7'],
};

function escapeXml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function wrapTitle(title, maxChars = 15, maxLines = 3) {
  const words = String(title || 'Sin título').trim().split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word.length > maxChars ? `${word.slice(0, maxChars - 1)}…` : word;
    }
    if (lines.length === maxLines) break;
  }
  if (current && lines.length < maxLines) lines.push(current);
  if (lines.length === 0) lines.push('Sin título');
  return lines;
}

/**
 * Generates an editorial cinema poster SVG data URI for titles without a custom image URL.
 */
export function generatePosterDataUri(item) {
  const palette = GENRE_PALETTES[item.genre] || ['#111827', '#312e81', '#f5b942'];
  const [c1, c2, accent] = palette;
  const lines = wrapTitle(item.title, 14, 3);
  const year = item.year || '';
  const typeLabel = item.type === 'series' ? 'SERIE' : 'PELÍCULA';
  const director = (item.creator || item.platform || '').slice(0, 26);

  // Deterministic geometric seed from title
  let hash = 0;
  for (let i = 0; i < (item.title || '').length; i += 1) {
    hash = (hash * 31 + item.title.charCodeAt(i)) % 997;
  }
  const cx = 80 + (hash % 180);
  const cy = 110 + ((hash * 7) % 150);
  const r1 = 68 + (hash % 46);

  const titleYStart = 320 - (lines.length - 1) * 28;
  const titleSvg = lines
    .map(
      (line, idx) =>
        `<text x="26" y="${titleYStart + idx * 32}" fill="#ffffff" font-family="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="27" font-weight="800" letter-spacing="-0.02em">${escapeXml(line)}</text>`
    )
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 460" width="320" height="460">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="58%" stop-color="${c2}"/>
        <stop offset="100%" stop-color="#090b10"/>
      </linearGradient>
      <radialGradient id="glow" cx="50%" cy="35%" r="60%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="scrim" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#090b10" stop-opacity="0.05"/>
        <stop offset="52%" stop-color="#090b10" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="#090b10" stop-opacity="0.94"/>
      </linearGradient>
    </defs>
    <rect width="320" height="460" fill="url(#bg)"/>
    <rect width="320" height="460" fill="url(#glow)"/>
    <circle cx="${cx}" cy="${cy}" r="${r1}" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="1.5"/>
    <circle cx="${cx}" cy="${cy}" r="${Math.round(r1 * 0.62)}" fill="${accent}" fill-opacity="0.14"/>
    <line x1="26" y1="246" x2="112" y2="246" stroke="${accent}" stroke-opacity="0.85" stroke-width="3" stroke-linecap="round"/>
    <rect width="320" height="460" fill="url(#scrim)"/>
    <text x="26" y="232" fill="${accent}" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="700" letter-spacing="0.18em">${escapeXml(typeLabel)}${year ? ` · ${escapeXml(year)}` : ''}</text>
    ${titleSvg}
    <text x="26" y="418" fill="#cbd5e1" fill-opacity="0.78" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="500">${escapeXml(item.genre || '')}${director ? ` · ${escapeXml(director)}` : ''}</text>
  </svg>`;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

const now = Date.now();
const day = 86_400_000;

export const INITIAL_ITEMS = [
  {
    id: 'cv-severance',
    title: 'Severance',
    type: 'series',
    status: 'watching',
    year: 2022,
    genre: 'Ciencia ficción',
    platform: 'Apple TV+',
    creator: 'Dan Erickson',
    runtime: '',
    totalSeasons: 2,
    currentSeason: 2,
    currentEpisode: 4,
    episodesPerSeason: 10,
    totalEpisodes: 20,
    watchedEpisodes: 14,
    rating: 5,
    favorite: true,
    posterUrl: '',
    synopsis:
      'Mark dirige un equipo de oficinistas cuyos recuerdos han sido divididos quirúrgicamente entre su vida laboral y personal.',
    notes: 'Fotografía impecable y misterio adictivo. El final de la T1 es inolvidable.',
    updatedAt: now - 1 * day,
  },
  {
    id: 'cv-dune-2',
    title: 'Dune: Parte Dos',
    type: 'movie',
    status: 'watched',
    year: 2024,
    genre: 'Ciencia ficción',
    platform: 'Max',
    creator: 'Denis Villeneuve',
    runtime: '2h 46m',
    totalSeasons: 0,
    currentSeason: 0,
    currentEpisode: 0,
    episodesPerSeason: 0,
    totalEpisodes: 0,
    watchedEpisodes: 0,
    rating: 5,
    favorite: true,
    posterUrl: '',
    synopsis:
      'Paul Atreides se une a Chani y a los Fremen mientras busca venganza contra los conspiradores que destruyeron a su familia.',
    notes: 'Sonido y escala visual brutales. Para volver a ver con buen volumen.',
    updatedAt: now - 2 * day,
  },
  {
    id: 'cv-the-bear',
    title: 'The Bear',
    type: 'series',
    status: 'watching',
    year: 2022,
    genre: 'Drama',
    platform: 'Disney+',
    creator: 'Christopher Storer',
    runtime: '',
    totalSeasons: 3,
    currentSeason: 2,
    currentEpisode: 5,
    episodesPerSeason: 10,
    totalEpisodes: 28,
    watchedEpisodes: 15,
    rating: 5,
    favorite: true,
    posterUrl: '',
    synopsis:
      'Un joven chef de alta cocina regresa a Chicago para dirigir la tienda de sándwiches familiar tras una tragedia.',
    notes: 'El episodio "Forks" es una obra maestra.',
    updatedAt: now - 3 * day,
  },
  {
    id: 'cv-shogun',
    title: 'Shōgun',
    type: 'series',
    status: 'pending',
    year: 2024,
    genre: 'Histórico',
    platform: 'Disney+',
    creator: 'Rachel Kondo y Justin Marks',
    runtime: '',
    totalSeasons: 1,
    currentSeason: 1,
    currentEpisode: 0,
    episodesPerSeason: 10,
    totalEpisodes: 10,
    watchedEpisodes: 0,
    rating: 0,
    favorite: false,
    posterUrl: '',
    synopsis:
      'En el Japón feudal del año 1600, Lord Yoshii Toranaga lucha por sobrevivir mientras un misterioso barco europeo naufraga cerca.',
    notes: 'Recomendada para ver sin prisas un fin de semana.',
    updatedAt: now - 4 * day,
  },
  {
    id: 'cv-parasite',
    title: 'Parásitos',
    type: 'movie',
    status: 'watched',
    year: 2019,
    genre: 'Thriller',
    platform: 'Filmin',
    creator: 'Bong Joon-ho',
    runtime: '2h 12m',
    totalSeasons: 0,
    currentSeason: 0,
    currentEpisode: 0,
    episodesPerSeason: 0,
    totalEpisodes: 0,
    watchedEpisodes: 0,
    rating: 5,
    favorite: true,
    posterUrl: '',
    synopsis:
      'La familia Kim, sin recursos, se infiltra poco a poco en el hogar de la adinerada familia Park hasta desatar un giro inesperado.',
    notes: 'Guion perfecto de principio a fin.',
    updatedAt: now - 5 * day,
  },
  {
    id: 'cv-arcane',
    title: 'Arcane',
    type: 'series',
    status: 'watching',
    year: 2021,
    genre: 'Animación',
    platform: 'Netflix',
    creator: 'Christian Linke y Alex Yee',
    runtime: '',
    totalSeasons: 2,
    currentSeason: 2,
    currentEpisode: 5,
    episodesPerSeason: 9,
    totalEpisodes: 18,
    watchedEpisodes: 14,
    rating: 5,
    favorite: false,
    posterUrl: '',
    synopsis:
      'Entre las tensiones de Piltover y el submundo de Zaun, dos hermanas luchan en bandos opuestos de una guerra tecnológica y mágica.',
    notes: 'Cada plano parece una pintura.',
    updatedAt: now - 6 * day,
  },
  {
    id: 'cv-oppenheimer',
    title: 'Oppenheimer',
    type: 'movie',
    status: 'watched',
    year: 2023,
    genre: 'Histórico',
    platform: 'Prime Video',
    creator: 'Christopher Nolan',
    runtime: '3h 00m',
    totalSeasons: 0,
    currentSeason: 0,
    currentEpisode: 0,
    episodesPerSeason: 0,
    totalEpisodes: 0,
    watchedEpisodes: 0,
    rating: 4,
    favorite: false,
    posterUrl: '',
    synopsis:
      'La historia del físico teórico J. Robert Oppenheimer y su papel decisivo en el Proyecto Manhattan.',
    notes: 'Ritmo vertiginoso a pesar de durar 3 horas.',
    updatedAt: now - 7 * day,
  },
  {
    id: 'cv-dark',
    title: 'Dark',
    type: 'series',
    status: 'watched',
    year: 2017,
    genre: 'Thriller',
    platform: 'Netflix',
    creator: 'Baran bo Odar y Jantje Friese',
    runtime: '',
    totalSeasons: 3,
    currentSeason: 3,
    currentEpisode: 8,
    episodesPerSeason: 8,
    totalEpisodes: 26,
    watchedEpisodes: 26,
    rating: 5,
    favorite: true,
    posterUrl: '',
    synopsis:
      'La desaparición de dos niños en un pueblo alemán expone los secretos ocultos y los vínculos temporales entre cuatro familias.',
    notes: 'La mejor serie de viajes en el tiempo.',
    updatedAt: now - 8 * day,
  },
  {
    id: 'cv-sociedad-nieve',
    title: 'La sociedad de la nieve',
    type: 'movie',
    status: 'pending',
    year: 2023,
    genre: 'Drama',
    platform: 'Netflix',
    creator: 'J. A. Bayona',
    runtime: '2h 24m',
    totalSeasons: 0,
    currentSeason: 0,
    currentEpisode: 0,
    episodesPerSeason: 0,
    totalEpisodes: 0,
    watchedEpisodes: 0,
    rating: 0,
    favorite: false,
    posterUrl: '',
    synopsis:
      'En 1972, el vuelo 571 de la Fuerza Aérea Uruguaya se estrella en el corazón de los Andes y los supervivientes deben cooperar para resistir.',
    notes: 'Pendiente para noche de cine.',
    updatedAt: now - 9 * day,
  },
  {
    id: 'cv-spiderverse',
    title: 'Spider-Man: Cruzando el Multiverso',
    type: 'movie',
    status: 'watched',
    year: 2023,
    genre: 'Animación',
    platform: 'Prime Video',
    creator: 'Joaquim Dos Santos',
    runtime: '2h 20m',
    totalSeasons: 0,
    currentSeason: 0,
    currentEpisode: 0,
    episodesPerSeason: 0,
    totalEpisodes: 0,
    watchedEpisodes: 0,
    rating: 5,
    favorite: false,
    posterUrl: '',
    synopsis:
      'Miles Morales viaja a través del Multiverso y se encuentra con un equipo de Spider-Personas encargadas de proteger su propia existencia.',
    notes: 'Deseando que llegue la tercera parte.',
    updatedAt: now - 10 * day,
  },
  {
    id: 'cv-succession',
    title: 'Succession',
    type: 'series',
    status: 'pending',
    year: 2018,
    genre: 'Drama',
    platform: 'Max',
    creator: 'Jesse Armstrong',
    runtime: '',
    totalSeasons: 4,
    currentSeason: 1,
    currentEpisode: 0,
    episodesPerSeason: 10,
    totalEpisodes: 39,
    watchedEpisodes: 0,
    rating: 0,
    favorite: false,
    posterUrl: '',
    synopsis:
      'Los hijos del magnate mediático Logan Roy compiten ferozmente por el control del imperio familiar cuando su salud comienza a flaquear.',
    notes: 'Muchos premios Emmy; empezar en cuanto termine The Bear.',
    updatedAt: now - 11 * day,
  },
  {
    id: 'cv-fallout',
    title: 'Fallout',
    type: 'series',
    status: 'pending',
    year: 2024,
    genre: 'Acción',
    platform: 'Prime Video',
    creator: 'Geneva Robertson-Dworet',
    runtime: '',
    totalSeasons: 1,
    currentSeason: 1,
    currentEpisode: 0,
    episodesPerSeason: 8,
    totalEpisodes: 8,
    watchedEpisodes: 0,
    rating: 0,
    favorite: false,
    posterUrl: '',
    synopsis:
      'Doscientos años después del apocalipsis, una residente de un refugio subterráneo sale al páramo radiactivo de Los Ángeles.',
    notes: '',
    updatedAt: now - 12 * day,
  },
];
