import last from 'lodash/last';
import range from 'lodash/range';
import sortBy from 'lodash/sortBy';

/**
 * Hands out the numbers in use again, in ascending order, so that entries which
 * did not move keep theirs. Entries without a number get the ones after the last.
 */
export function getOrderNumbers(current: unknown[]) {
  const numbers = sortBy(current.filter((value): value is number => Number.isFinite(value)));
  if (new Set(numbers).size < numbers.length) {
    return range(1, current.length + 1);
  }
  const next = Math.floor(last(numbers) ?? 0) + 1;
  return [...numbers, ...range(next, next + current.length - numbers.length)];
}
