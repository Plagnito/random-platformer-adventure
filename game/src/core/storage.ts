// Stockage local-first (localStorage). Tout le jeu fonctionne sans compte.
// Si le stockage est indisponible (navigation privée), on dégrade silently.

const P = 'rpa1:';

// Un fantôme pèse plus de 100 Ko et random garde 128 Ko par jeu : il reste en mémoire, le temps de la visite.
const enMemoire = new Map<string, unknown>();
const estFantome = (key: string): boolean => key.startsWith('ghost:');
const RECORDS_GARDES = 150;

export function load<T>(key: string, fallback: T): T {
  if (estFantome(key)) return (enMemoire.get(key) as T | undefined) ?? fallback;
  try {
    const raw = localStorage.getItem(P + key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** Chaque seed a son record : les plus anciens s'effacent pour que la sauvegarde ne déborde jamais. */
function elaguer(): void {
  const records: { k: string; date: string }[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k?.startsWith(P + 'pb:')) records.push({ k, date: String(JSON.parse(localStorage.getItem(k) ?? '{}').date ?? '') });
  }
  records.sort((a, b) => (a.date < b.date ? 1 : -1));
  for (const { k } of records.slice(RECORDS_GARDES)) {
    localStorage.removeItem(k);
    localStorage.removeItem(k.replace(P + 'pb:', P + 'best:'));
  }
}

export function save(key: string, value: unknown): void {
  if (estFantome(key)) {
    enMemoire.set(key, value);
    return;
  }
  try {
    localStorage.setItem(P + key, JSON.stringify(value));
    if (key.startsWith('pb:')) elaguer();
  } catch {
    /* quota / privé : on ignore */
  }
}

export interface PBData {
  ticks: number;
  deaths: number;
  date: string;
  splits: number[];
}

// Fantôme V0 : positions par tick (V1 = replay d'inputs, 2 octets/tick).
// frames = [roomIdx, x, y, face, dashFlag] x N
export interface GhostData {
  ticks: number;
  frames: number[][];
}

export interface Settings {
  music: boolean;
  sfx: boolean;
  detente: boolean;
  lastSeed: string;
}

export const pbKey = (mode: string, seed: string) => `pb:${mode}:${seed}`;
export const ghostKey = (mode: string, seed: string) => `ghost:${mode}:${seed}`;

export function loadSettings(): Settings {
  return load<Settings>('settings', { music: true, sfx: true, detente: false, lastSeed: '' });
}
export function saveSettings(s: Settings): void {
  save('settings', s);
}

export function loadAch(): string[] {
  return load<string[]>('ach', []);
}
export function saveAch(ids: string[]): void {
  save('ach', ids);
}
