import { describe, expect, it } from 'vitest';
import { toUpperCaseFirst } from './utils';

describe('toUpperCaseFirst', () => {
  it('uppercases the first character only', () => {
    expect(toUpperCaseFirst('grocy')).toBe('Grocy');
    expect(toUpperCaseFirst('GROCY')).toBe('GROCY');
  });

  it('handles an empty string', () => {
    expect(toUpperCaseFirst('')).toBe('');
  });
});
