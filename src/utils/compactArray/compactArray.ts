/**
 * Maximum array index (2^32 - 2).
 */
const MAX_ARRAY_INDEX = 4294967294;

/**
 * Removes the empty slots of an array in place while keeping the order of
 * its items. Only the existing keys are visited, so the cost depends on the
 * number of items and not on the length of the array.
 *
 * @param array The array to compact.
 */
export function compactArray(array: unknown[]): void {
  // Collect existing items in index order
  const items: unknown[] = [];
  for (const key of Object.keys(array)) {
    if (isArrayIndex(key)) {
      items.push(array[Number(key)]);
    }
  }

  // Replace items of array with collected items
  array.length = 0;
  for (const item of items) {
    array.push(item);
  }
}

/**
 * Counts the existing items of an array. Only the existing keys are visited,
 * so the cost depends on the number of items and not on the length of the
 * array.
 *
 * @param array The array to count.
 *
 * @returns The number of existing items.
 */
export function countArrayItems(array: unknown[]): number {
  let count = 0;
  for (const key of Object.keys(array)) {
    if (isArrayIndex(key)) {
      count++;
    }
  }
  return count;
}

/**
 * Checks whether a key is an array index.
 *
 * @param key The key to check.
 *
 * @returns Whether it is an array index.
 */
export function isArrayIndex(key: string): boolean {
  const index = Number(key);
  return (
    Number.isInteger(index) &&
    index >= 0 &&
    index <= MAX_ARRAY_INDEX &&
    String(index) === key
  );
}
