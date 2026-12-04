import {
  charReports,
  topConfusions,
  totals,
  initialProgress,
  KOCH_ORDER,
  pickNextChar,
  dueChars,
  recordAttempt,
  setLevel,
  unlockedChars,
  UNLOCK_WINDOW,
  windowAccuracy,
} from '../koch';
import { review } from '../srs';

describe('koch', () => {
  it('starts with K and M', () => {
    expect(unlockedChars(initialProgress())).toEqual(['K', 'M']);
  });

  it('unlocks the next character after enough correct answers', () => {
    let p = initialProgress();
    let unlocked: string | undefined;
    for (let i = 0; i < UNLOCK_WINDOW; i++) {
      const r = recordAttempt(p, i % 2 ? 'K' : 'M', i !== 3); // 1 Fehler = 95 %
      p = r.progress;
      unlocked = r.unlocked ?? unlocked;
    }
    expect(unlocked).toBe('U');
    expect(p.level).toBe(3);
    expect(p.window).toEqual([]);
  });

  it('does not unlock below 90 %', () => {
    let p = initialProgress();
    for (let i = 0; i < UNLOCK_WINDOW; i++) {
      p = recordAttempt(p, 'K', i % 5 !== 0).progress; // 80 %
    }
    expect(p.level).toBe(2);
    expect(windowAccuracy(p)).toBeCloseTo(0.8);
  });

  it('tracks per-character stats', () => {
    let p = initialProgress();
    p = recordAttempt(p, 'K', true).progress;
    p = recordAttempt(p, 'K', false).progress;
    expect(p.stats.K).toEqual({ attempts: 2, correct: 1, recent: [true, false] });
  });

  it('clamps manual levels', () => {
    expect(setLevel(initialProgress(), 0).level).toBe(2);
    expect(setLevel(initialProgress(), 999).level).toBe(KOCH_ORDER.length);
  });

  it('picks only unlocked characters and prefers weak ones', () => {
    let p = initialProgress();
    for (let i = 0; i < 10; i++) p = recordAttempt(p, 'K', false).progress;
    for (const c of ['M', 'U', 'R']) for (let i = 0; i < 10; i++) p = recordAttempt(p, c, true).progress;
    p = setLevel(p, 4);
    let seed = 1;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const counts: Record<string, number> = {};
    for (let i = 0; i < 2000; i++) {
      const c = pickNextChar(p, undefined, rnd);
      counts[c] = (counts[c] ?? 0) + 1;
    }
    expect(Object.keys(counts).sort()).toEqual(['K', 'M', 'R', 'U']);
    expect(counts.K).toBeGreaterThan(counts.M);
  });

  it('records confusions and reports weakest characters first', () => {
    let p = initialProgress();
    p = recordAttempt(p, 'K', false, 'M').progress;
    p = recordAttempt(p, 'K', false, 'M').progress;
    p = recordAttempt(p, 'K', true, 'K').progress;
    p = recordAttempt(p, 'M', true, 'M').progress;
    expect(p.stats.K.confused).toEqual({ M: 2 });
    expect(p.stats.M.confused).toBeUndefined();
    const reports = charReports(p);
    expect(reports.map((r) => r.char)).toEqual(['K', 'M']);
    expect(reports[0].errorRate).toBeCloseTo(2 / 3);
    expect(topConfusions(p)).toEqual([{ char: 'K', answered: 'M', count: 2 }]);
    expect(totals(p)).toEqual({ attempts: 4, correct: 2 });
  });

  it('ignores single confusions and respects the minimum attempts', () => {
    let p = initialProgress();
    p = recordAttempt(p, 'K', false, 'M').progress;
    expect(topConfusions(p)).toEqual([]);
    expect(charReports(p, 2)).toEqual([]);
  });

  describe('pickNextChar mit Zeichen-SRS', () => {
    const lvl4 = () => {
      let p = initialProgress();
      p = { ...p, level: 4 };
      return p;
    };
    const NOW = 1_000_000;

    it('bevorzugt faellige Zeichen im Mischanteil', () => {
      const p = lvl4(); // K M U R
      // R ist faellig, alle anderen nicht.
      let srs = review({}, 'R', true, NOW - 2 * 24 * 3600_000); // Kasten 1, 10 min, laengst faellig
      srs = review(srs, 'K', true, NOW);
      srs = review(srs, 'M', true, NOW);
      srs = review(srs, 'U', true, NOW);
      expect(pickNextChar(p, undefined, () => 0.1, srs, NOW)).toBe('R');
    });

    it('nimmt bei hohem Zufallswert die bestehende Gewichtung', () => {
      const p = lvl4();
      const srs = review({}, 'R', true, NOW - 2 * 24 * 3600_000);
      // 0.99 liegt ueber dem Anteil faelliger Zeichen: Ergebnis wie ohne srs.
      expect(pickNextChar(p, undefined, () => 0.99, srs, NOW)).toBe(pickNextChar(p, undefined, () => 0.99));
    });

    it('verhaelt sich ohne faellige Zeichen wie bisher', () => {
      const p = lvl4();
      const srs = review({}, 'R', true, NOW); // erst in 10 min faellig
      for (const r of [0.05, 0.4, 0.9]) {
        expect(pickNextChar(p, 'K', () => r, srs, NOW)).toBe(pickNextChar(p, 'K', () => r));
      }
    });

    it('wiederholt das vorige Zeichen nicht, wenn andere faellig sind und ignoriert nicht freigeschaltete', () => {
      const p = lvl4();
      let srs = review({}, 'R', true, NOW - 3 * 24 * 3600_000);
      srs = review(srs, 'U', true, NOW - 3 * 24 * 3600_000);
      srs = review(srs, 'Z', true, NOW - 3 * 24 * 3600_000); // nicht freigeschaltet
      expect(pickNextChar(p, 'R', () => 0.1, srs, NOW)).toBe('U');
    });
  });

  it('zaehlt faellige freigeschaltete Zeichen', () => {
    const p = { ...initialProgress(), level: 4 };
    let srs = review({}, 'R', true, 0);
    srs = review(srs, 'Z', true, 0);
    expect(dueChars(p, srs, 10 * 24 * 3600_000)).toEqual(['R']);
  });
});
