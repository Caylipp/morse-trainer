import { expectedCodes, judgeKeyed } from '../abbrevKey';

describe('expectedCodes', () => {
  it('gives one code per character', () => {
    expect(expectedCodes('QRM')).toEqual(['--.-', '.-.', '--']);
    expect(expectedCodes('73')).toEqual(['--...', '...--']);
  });

  it('treats a prosign as a single code', () => {
    expect(expectedCodes('<AR>')).toEqual(['.-.-.']);
    expect(expectedCodes('<SK>')).toEqual(['...-.-']);
  });
});

describe('judgeKeyed', () => {
  it('is pending while nothing was keyed', () => {
    expect(judgeKeyed('CQ', [])).toMatchObject({ state: 'pending', matched: 0 });
  });

  it('is pending while the keyed letters and the open one are a correct start', () => {
    expect(judgeKeyed('CQ', ['-.-.'], '--')).toMatchObject({ state: 'pending', matched: 1 });
    expect(judgeKeyed('CQ', [], '-.')).toMatchObject({ state: 'pending', matched: 0 });
  });

  it('is correct when all letters match', () => {
    expect(judgeKeyed('CQ', ['-.-.', '--.-'])).toMatchObject({ state: 'correct', matched: 2 });
  });

  it('accepts a prosign keyed as one run', () => {
    expect(judgeKeyed('<AR>', ['.-.-.'])).toMatchObject({ state: 'correct' });
    expect(judgeKeyed('<AR>', [], '.-.-')).toMatchObject({ state: 'pending' });
  });

  it('does not accept a prosign split into letters (A R)', () => {
    expect(judgeKeyed('<AR>', ['.-', '.-.'])).toMatchObject({ state: 'wrong' });
  });

  it('is wrong on a wrong letter and reports how many were right', () => {
    expect(judgeKeyed('QRM', ['--.-', '.-.', '-.'])).toMatchObject({ state: 'wrong', matched: 2 });
  });

  it('is wrong early when the open letter cannot become the expected one', () => {
    expect(judgeKeyed('CQ', [], '.')).toMatchObject({ state: 'wrong', matched: 0 });
  });

  it('is wrong when more letters were keyed than expected', () => {
    expect(judgeKeyed('CQ', ['-.-.', '--.-', '.'])).toMatchObject({ state: 'wrong' });
  });

  it('returns the expected codes for the hint', () => {
    expect(judgeKeyed('DE', []).expected).toEqual(['-..', '.']);
  });
});
