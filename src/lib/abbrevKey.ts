/**
 * Rückwärts-Übung bei Abkürzungen: Bedeutung sehen, den Code selbst tasten.
 * Reine Prüflogik. Die Tast-Erkennung (Punkt/Strich, Pausen, Tempo-Anpassung)
 * übernimmt der MorseDecoder; hier werden nur die erkannten Buchstaben-Codes
 * verglichen. So bleibt die Prüfung nachsichtig bei Timing: Es zählt nur, ob
 * die Folge von Punkten und Strichen je Zeichen stimmt.
 */

import { codeOf, tokenizeText } from './morse';

export type KeyedState = 'pending' | 'correct' | 'wrong';

export interface KeyedJudgement {
  state: KeyedState;
  /** Anzahl der bereits richtig getasteten Zeichen am Anfang. */
  matched: number;
  /** Erwartete Codes, ein Eintrag je Zeichen (Prosign = ein Eintrag). */
  expected: string[];
}

/** Erwartete Codes je Zeichen; ein Prosign wie `<AR>` ist ein einziges Zeichen. */
export function expectedCodes(target: string): string[] {
  return tokenizeText(target)
    .flat()
    .map((token) => codeOf(token) ?? '');
}

/**
 * Beurteilt das bisher Getastete.
 * @param letters abgeschlossene Buchstaben-Codes (z. B. '--.-')
 * @param open Punkte/Striche des gerade entstehenden Zeichens
 */
export function judgeKeyed(target: string, letters: readonly string[], open = ''): KeyedJudgement {
  const expected = expectedCodes(target);
  let matched = 0;
  while (matched < letters.length && matched < expected.length && letters[matched] === expected[matched]) {
    matched++;
  }
  if (matched < letters.length) return { state: 'wrong', matched, expected };
  if (matched === expected.length) {
    return { state: open ? 'wrong' : 'correct', matched, expected };
  }
  const next = expected[matched];
  if (open && !next.startsWith(open)) return { state: 'wrong', matched, expected };
  return { state: 'pending', matched, expected };
}
