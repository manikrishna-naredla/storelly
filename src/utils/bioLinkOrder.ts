import { BioLink } from '../types';

/**
 * Deterministically sort Bio Links strictly by numeric `order`,
 * breaking ties by `createdAt` ascending, then document `id` lexicographically.
 * Never leaves ordering to non-deterministic Firestore document ID order.
 */
export function sortBioLinks<T extends Partial<BioLink>>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const orderA =
      typeof a?.order === 'number' && Number.isFinite(a.order)
        ? a.order
        : Number.MAX_SAFE_INTEGER;
    const orderB =
      typeof b?.order === 'number' && Number.isFinite(b.order)
        ? b.order
        : Number.MAX_SAFE_INTEGER;

    if (orderA !== orderB) return orderA - orderB;

    const createdA =
      typeof a?.createdAt === 'number' && Number.isFinite(a.createdAt)
        ? a.createdAt
        : 0;
    const createdB =
      typeof b?.createdAt === 'number' && Number.isFinite(b.createdAt)
        ? b.createdAt
        : 0;

    if (createdA !== createdB) return createdA - createdB;

    return String(a?.id || '').localeCompare(String(b?.id || ''));
  });
}

/**
 * Clone array and stamp clean sequential `order: 0..N-1` indices.
 */
export function normalizeBioLinksOrder<T extends Partial<BioLink>>(items: readonly T[]): T[] {
  return items.map((item, index) => ({
    ...item,
    order: index,
  }) as T);
}

/**
 * Returns true if any link is missing a valid numeric `order` or if two links share the same `order`.
 */
export function hasBioLinkOrderCollisionOrGaps(items: ReadonlyArray<Partial<BioLink>>): boolean {
  if (items.length <= 1) {
    return items.length === 1 && (typeof items[0].order !== 'number' || !Number.isFinite(items[0].order));
  }
  const seen = new Set<number>();
  for (const item of items) {
    if (typeof item.order !== 'number' || !Number.isFinite(item.order)) {
      return true;
    }
    if (seen.has(item.order)) {
      return true;
    }
    seen.add(item.order);
  }
  return false;
}

/**
 * Immutably move a bio link from `fromIndex` to `toIndex` and re-index `order: 0..N-1`.
 */
export function reorderBioLinksToIndex<T extends Partial<BioLink>>(
  items: readonly T[],
  fromIndex: number,
  toIndex: number
): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return normalizeBioLinksOrder<T>(items);
  }

  const next: T[] = items.map((item) => ({ ...item }));
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return normalizeBioLinksOrder<T>(next);
}

/**
 * Compute next collision-free bottom `order` index even after deletions create gaps.
 */
export function getNextBottomBioLinkOrder(items: Array<Partial<BioLink>>): number {
  const maxOrder = items.reduce((max, item) => {
    const val = typeof item.order === 'number' && Number.isFinite(item.order) ? item.order : -1;
    return val > max ? val : max;
  }, -1);
  return maxOrder + 1;
}
