import { normalizePath, parsePositiveInt, validateName } from '../../src/validate';

describe('parsePositiveInt', () => {
  it('accepts positive integer strings', () => {
    expect(parsePositiveInt('1')).toBe(1);
    expect(parsePositiveInt('42')).toBe(42);
    expect(parsePositiveInt('007')).toBe(7);
  });

  it('rejects zero and negatives', () => {
    expect(parsePositiveInt('0')).toBeNull();
    expect(parsePositiveInt('-3')).toBeNull();
    expect(parsePositiveInt(0)).toBeNull();
    expect(parsePositiveInt(-3)).toBeNull();
    expect(parsePositiveInt(2.5)).toBeNull();
  });

  it('rejects non-numeric input and non-strings', () => {
    expect(parsePositiveInt('abc')).toBeNull();
    expect(parsePositiveInt('12abc')).toBeNull();
    expect(parsePositiveInt('')).toBeNull();
    expect(parsePositiveInt(undefined)).toBeNull();
    expect(parsePositiveInt(null)).toBeNull();
  });

  it('accepts positive integer numbers (JSON bodies)', () => {
    expect(parsePositiveInt(7)).toBe(7);
  });
});

describe('validateName', () => {
  it('trims and accepts valid names', () => {
    expect(validateName('  widget  ')).toEqual({ ok: true, value: 'widget' });
    expect(validateName('a')).toEqual({ ok: true, value: 'a' });
  });

  it('rejects empty names after trimming', () => {
    expect(validateName('   ').ok).toBe(false);
    expect(validateName('').ok).toBe(false);
  });

  it('rejects names longer than 200 characters', () => {
    const result = validateName('x'.repeat(201));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('200');
    expect(validateName('x'.repeat(200)).ok).toBe(true);
  });

  it('rejects non-string values', () => {
    expect(validateName(42).ok).toBe(false);
    expect(validateName(undefined).ok).toBe(false);
    expect(validateName(null).ok).toBe(false);
    expect(validateName({ name: 'x' }).ok).toBe(false);
  });
});

describe('normalizePath', () => {
  it('collapses numeric segments to :id', () => {
    expect(normalizePath('/api/items/12')).toBe('/api/items/:id');
    expect(normalizePath('/api/items/12/sub/44')).toBe('/api/items/:id/sub/:id');
  });

  it('leaves non-numeric paths untouched', () => {
    expect(normalizePath('/healthz')).toBe('/healthz');
    expect(normalizePath('/api/demo/burn')).toBe('/api/demo/burn');
  });

  it('truncates very long paths to keep labels bounded', () => {
    const long = `/${'a'.repeat(200)}`;
    expect(normalizePath(long).length).toBe(80);
    expect(normalizePath(long).endsWith('...')).toBe(true);
  });
});
