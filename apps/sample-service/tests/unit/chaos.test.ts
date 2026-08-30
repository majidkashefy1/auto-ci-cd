import { shouldFail } from '../../src/chaos';

describe('shouldFail', () => {
  it('never fails when forceErrors is 0', () => {
    expect(shouldFail(0, 0)).toBe(false);
    expect(shouldFail(0, 0.999)).toBe(false);
    expect(shouldFail(0, 1)).toBe(false);
  });

  it('fails when the injected random is below the threshold', () => {
    expect(shouldFail(0.5, 0.4)).toBe(true);
    expect(shouldFail(0.5, 0.6)).toBe(false);
  });

  it('treats a random exactly at the threshold as passing', () => {
    expect(shouldFail(0.5, 0.5)).toBe(false);
  });

  it('fails for every random below 1 when forceErrors is 1', () => {
    expect(shouldFail(1, 0)).toBe(true);
    expect(shouldFail(1, 0.99)).toBe(true);
  });

  it('treats negative thresholds as zero', () => {
    expect(shouldFail(-1, 0)).toBe(false);
  });
});
