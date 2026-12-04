import { CALLSIGN_PREFIXES, generateCallsign, judgeCallsign, seededRandom } from '../callsign';
import { KOCH_ORDER } from '../koch';

const SHAPE = /^[A-Z0-9]{1,2}\d[A-Z]{1,3}$/;

describe('seededRandom', () => {
  it('liefert bei gleichem Seed dieselbe Folge im Bereich [0, 1)', () => {
    const a = seededRandom(42);
    const b = seededRandom(42);
    for (let i = 0; i < 20; i++) {
      const v = a();
      expect(v).toBe(b());
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('generateCallsign', () => {
  it('ist bei gleichem Seed reproduzierbar', () => {
    expect(generateCallsign(seededRandom(7))).toBe(generateCallsign(seededRandom(7)));
  });

  it('baut Präfix, Ziffer und Suffix aus 1 bis 3 Buchstaben', () => {
    const rnd = seededRandom(1);
    for (let i = 0; i < 300; i++) {
      const cs = generateCallsign(rnd);
      expect(cs).toMatch(SHAPE);
      expect(cs.length).toBeLessThanOrEqual(7);
    }
  });

  it('nutzt verschiedene Präfixe (DL, OE, G, K ...)', () => {
    const rnd = seededRandom(3);
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) seen.add(generateCallsign(rnd).replace(/\d.*$/, ''));
    expect(seen.size).toBeGreaterThan(8);
    expect(CALLSIGN_PREFIXES).toEqual(expect.arrayContaining(['DL', 'DK', 'OE', 'G', 'K']));
  });

  it('beschränkt sich auf erlaubte Zeichen, wenn genug vorhanden sind', () => {
    const allowed = KOCH_ORDER.slice(0, 26); // enthält u. a. K M U R E S N A P T L W I ... und 5
    const rnd = seededRandom(9);
    for (let i = 0; i < 300; i++) {
      const cs = generateCallsign(rnd, { allowed });
      expect(cs).toMatch(SHAPE);
      for (const c of cs) expect(allowed).toContain(c);
    }
  });

  it('ergänzt fehlende Ziffern bzw. Buchstaben, statt zu scheitern', () => {
    const cs = generateCallsign(seededRandom(5), { allowed: ['K', 'M'] });
    expect(cs).toMatch(SHAPE);
    expect(generateCallsign(seededRandom(5), { allowed: [] })).toMatch(SHAPE);
  });
});

describe('judgeCallsign', () => {
  it('erkennt eine richtige Eingabe, auch klein und mit Leerzeichen', () => {
    const r = judgeCallsign('DL1ABC', ' dl1 abc ');
    expect(r.correct).toBe(true);
    expect(r.wrong).toBe(0);
    expect(r.chars.map((c) => c.state)).toEqual(Array(6).fill('ok'));
  });

  it('markiert falsche Zeichen einzeln', () => {
    const r = judgeCallsign('DL1ABC', 'DL7ABD');
    expect(r.correct).toBe(false);
    expect(r.chars.map((c) => c.state)).toEqual(['ok', 'ok', 'wrong', 'ok', 'ok', 'wrong']);
    expect(r.chars[2]).toEqual({ expected: '1', typed: '7', state: 'wrong' });
    expect(r.wrong).toBe(2);
  });

  it('markiert fehlende Zeichen', () => {
    const r = judgeCallsign('OE3XY', 'OE3');
    expect(r.chars.map((c) => c.state)).toEqual(['ok', 'ok', 'ok', 'missing', 'missing']);
    expect(r.correct).toBe(false);
    expect(r.wrong).toBe(2);
  });

  it('meldet überzählige Zeichen, ohne die Treffer zu ändern', () => {
    const r = judgeCallsign('K1AB', 'K1ABC');
    expect(r.extra).toBe('C');
    expect(r.correct).toBe(false);
    expect(r.wrong).toBe(1);
  });

  it('leere Eingabe zählt alles als fehlend', () => {
    const r = judgeCallsign('G4X', '');
    expect(r.chars.every((c) => c.state === 'missing')).toBe(true);
    expect(r.correct).toBe(false);
  });
});
