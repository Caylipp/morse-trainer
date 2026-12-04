/**
 * Rufzeichen-Übung: zufällige, realistisch aufgebaute Amateurfunk-Rufzeichen
 * (Präfix, Ziffer, Suffix aus 1 bis 3 Buchstaben) und zeichenweise Bewertung.
 * Es sind reine Muster, keine echten Rufzeichen aus einer Datenbank.
 *
 * Alle Funktionen sind rein; der Zufall wird übergeben (seedbar über `seededRandom`).
 */

/** Gängige Länderpräfixe (ohne Ziffer), nur als Muster. */
export const CALLSIGN_PREFIXES: readonly string[] = [
  'DL', 'DK', 'DJ', 'DF', 'DB', 'DH', 'DC', 'DD', 'DG', 'DO',
  'OE', 'HB', 'PA', 'ON', 'OZ', 'SM', 'LA', 'OH', 'SP', 'OK',
  'F', 'G', 'M', 'I', 'EA', 'CT', 'YO', 'LY', 'UA', 'JA',
  'K', 'W', 'N', 'AA', 'KB', 'WB', 'VE', 'VK', 'ZL', 'LU',
];

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const DIGITS = '0123456789'.split('');

/** Kleiner, seedbarer Zufallsgenerator (mulberry32), Werte in [0, 1). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface CallsignOptions {
  /**
   * Erlaubte Zeichen (z. B. die freigeschalteten Koch-Zeichen). Fehlen Ziffern
   * oder mindestens zwei Buchstaben, werden alle Ziffern bzw. Buchstaben genommen,
   * damit immer ein gültiges Rufzeichen entsteht.
   */
  allowed?: readonly string[];
}

const pick = <T,>(list: readonly T[], random: () => number): T =>
  list[Math.min(list.length - 1, Math.floor(random() * list.length))];

export function generateCallsign(random: () => number, options: CallsignOptions = {}): string {
  const allowed = options.allowed ? new Set(options.allowed.map((c) => c.toUpperCase())) : undefined;
  let letters = allowed ? LETTERS.filter((c) => allowed.has(c)) : LETTERS;
  if (letters.length < 2) letters = LETTERS;
  let digits = allowed ? DIGITS.filter((c) => allowed.has(c)) : DIGITS;
  if (digits.length === 0) digits = DIGITS;

  // Präfix: bevorzugt ein echtes Muster, sonst aus den erlaubten Buchstaben gebaut.
  const fitting = allowed
    ? CALLSIGN_PREFIXES.filter((p) => p.split('').every((c) => letters.includes(c)))
    : CALLSIGN_PREFIXES;
  const prefix =
    fitting.length > 0 && (!allowed || random() < 0.7)
      ? pick(fitting, random)
      : Array.from({ length: 1 + Math.floor(random() * 2) }, () => pick(letters, random)).join('');

  const digit = pick(digits, random);
  // Suffix: meist 2 oder 3 Buchstaben, selten 1.
  const r = random();
  const suffixLen = r < 0.1 ? 1 : r < 0.55 ? 2 : 3;
  const suffix = Array.from({ length: suffixLen }, () => pick(letters, random)).join('');
  return prefix + digit + suffix;
}

export type CallsignCharState = 'ok' | 'wrong' | 'missing';

export interface CallsignChar {
  expected: string;
  typed: string;
  state: CallsignCharState;
}

export interface CallsignJudgement {
  correct: boolean;
  /** Ein Eintrag je erwartetem Zeichen. */
  chars: CallsignChar[];
  /** Überzählige Zeichen am Ende der Eingabe. */
  extra: string;
  /** Anzahl falscher, fehlender und überzähliger Zeichen. */
  wrong: number;
}

/** Normalisiert Eingabe: Großbuchstaben, ohne Leerzeichen. */
export function normalizeCallsign(text: string): string {
  return text.toUpperCase().replace(/\s+/g, '');
}

/** Vergleicht Zeichen für Zeichen (Position für Position). */
export function judgeCallsign(expected: string, typed: string): CallsignJudgement {
  const exp = normalizeCallsign(expected);
  const got = normalizeCallsign(typed);
  const chars: CallsignChar[] = exp.split('').map((e, i) => {
    const t = got[i] ?? '';
    return { expected: e, typed: t, state: t === '' ? 'missing' : t === e ? 'ok' : 'wrong' };
  });
  const extra = got.slice(exp.length);
  const wrong = chars.filter((c) => c.state !== 'ok').length + extra.length;
  return { correct: wrong === 0, chars, extra, wrong };
}
