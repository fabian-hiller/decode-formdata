import { describe, expect, test } from 'vitest';
import { compactArray, countArrayItems } from './compactArray.ts';

describe('compactArray', () => {
  test('should remove empty slots and keep order', () => {
    const array: unknown[] = [];
    array[5] = 'b';
    array[1] = 'a';
    array[10_000_000] = 'c';
    compactArray(array);
    expect(array).toStrictEqual(['a', 'b', 'c']);
  });

  test('should keep dense arrays unchanged', () => {
    const array = ['a', 'b', 'c'];
    compactArray(array);
    expect(array).toStrictEqual(['a', 'b', 'c']);
  });

  test('should count existing items only', () => {
    const array: unknown[] = [];
    array[3] = 'a';
    array[10_000_000] = 'b';
    expect(countArrayItems(array)).toBe(2);
  });
});
