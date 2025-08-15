/*
 Core allocation logic ported from slider.example.js, adapted for React usage.
 This module manages integer percentage weights that always sum to 100, supports
 locking rows, proportional redistribution, add/delete, and rebalancing of
 unlocked rows.
*/

export type AllocationModelSnapshot = {
  weights: number[];
  lockedIndices: number[];
  unlockedIndices: number[];
  freedom: boolean; // true if there are more than 2 unlocked rows
};

export interface AllocationModel {
  readonly size: number;
  readonly freedom: boolean;
  getWeights(): number[];
  getWeight(index: number): number;
  getLocked(index: number): boolean;
  getLockedIndices(): number[];
  getUnlockedIndices(): number[];
  getMin(index: number): number; // always 0
  getMax(index: number): number; // 100 - sum(locked other weights)
  lock(index: number, locked: boolean): boolean; // returns current freedom
  setWeightAndRedistribute(index: number, value: number): void;
  balanceUnlockedRows(): void;
  addRow(): number; // returns new index
  deleteRow(index: number): void;
  snapshot(): AllocationModelSnapshot;
}

const sum = (values: number[]): number => values.reduce((a, b) => a + b, 0);
const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const count = (length: number): number[] => Array.from({ length }, (_, i) => i);

const range = (start: number, stop: number): number[] =>
  Array.from({ length: Math.max(0, stop - start) }, (_, i) => start + i);

const compareBy =
  <T>(relation: (value: T) => number) =>
  (a: T, b: T) =>
    relation(a) - relation(b);

export const createAllocationModel = (
  initialWeights: number[] = [],
  initialLockedIndices: number[] = []
): AllocationModel => {
  if (initialWeights.some((w) => w <= 0)) {
    // In the DOM example, weights must be nonzero at init
    // For our usage, allow empty, but if provided, they must be > 0
    throw new Error("weights must be nonzero");
  }

  const lockedRows = new Set<number>(initialLockedIndices);
  const unlockedRows = new Set<number>(count(initialWeights.length));
  for (const lock of lockedRows) unlockedRows.delete(lock);

  const weights = initialWeights.slice();

  const distributeRemnant = (order: number[], remnant: number) => {
    for (const idx of order) {
      if (remnant <= 0) break;
      weights[idx] += 1;
      remnant -= 1;
    }
  };

  const distributeProportionately = (
    order: number[],
    factor: number,
    constant: number
  ) => {
    const beforeWeightSum = sum(order.map((i) => weights[i]));
    const afterWeightSum = Math.floor(beforeWeightSum * factor + constant);
    if (order.length === 0) return;
    if (order.length === 1) {
      weights[order[0]] = afterWeightSum;
      return;
    }
    order.sort(compareBy((i) => weights[i]));
    let remnant = afterWeightSum;
    if (beforeWeightSum === 0) {
      const mean = Math.floor(afterWeightSum / order.length);
      for (const i of order) {
        weights[i] = mean;
        remnant -= mean;
      }
    } else {
      for (const i of order) {
        const part = Math.floor(
          (afterWeightSum * weights[i]) / beforeWeightSum
        );
        weights[i] = part;
        remnant -= part;
      }
    }
    distributeRemnant(order, remnant);
  };

  const api: AllocationModel = {
    get size() {
      return weights.length;
    },
    get freedom() {
      return unlockedRows.size > 2;
    },
    getWeights() {
      return weights.slice();
    },
    getWeight(index: number) {
      return weights[index] ?? 0;
    },
    getLocked(index: number) {
      return lockedRows.has(index);
    },
    getLockedIndices() {
      return Array.from(lockedRows.values());
    },
    getUnlockedIndices() {
      return Array.from(unlockedRows.values());
    },
    getMin(_index: number) {
      return 0;
    },
    getMax(index: number) {
      // Max is 100 minus sum of other locked weights
      const lockedOthers = weights
        .map((w, j) => (j !== index && lockedRows.has(j) ? w : 0))
        .reduce((a, b) => a + b, 0);
      return 100 - lockedOthers;
    },
    lock(index: number, locked: boolean) {
      if (locked && unlockedRows.size <= 2) {
        throw new Error(
          "Cannot remove all degrees of freedom. UI should stop you"
        );
      }
      if (locked) {
        lockedRows.add(index);
        unlockedRows.delete(index);
      } else {
        lockedRows.delete(index);
        unlockedRows.add(index);
      }
      return unlockedRows.size > 2;
    },
    setWeightAndRedistribute(index: number, value: number) {
      if (lockedRows.has(index)) {
        throw new Error("Cannot alter locked row");
      }
      const clamped = clamp(value, api.getMin(index), api.getMax(index));
      let afterWeightSum = 100 - clamped;
      for (const lockedRow of lockedRows) {
        afterWeightSum -= weights[lockedRow];
      }
      const order = count(weights.length).filter(
        (j) => index !== j && unlockedRows.has(j)
      );
      weights[index] = clamped;
      distributeProportionately(order, 0, afterWeightSum);
    },
    deleteRow(index: number) {
      // shift locked / unlocked sets after deletion point
      lockedRows.delete(index);
      unlockedRows.delete(index);
      for (const j of range(index + 1, weights.length)) {
        if (lockedRows.has(j)) {
          lockedRows.delete(j);
          lockedRows.add(j - 1);
        } else if (unlockedRows.has(j)) {
          unlockedRows.delete(j);
          unlockedRows.add(j - 1);
        }
      }

      if (weights.length === 1) {
        weights.pop();
        return;
      }
      if (weights.length === 2) {
        weights.pop();
        weights[0] = 100;
        return;
      }

      const [redistributeWeight] = weights.splice(index, 1);
      const order = count(weights.length).filter((j) => unlockedRows.has(j));
      distributeProportionately(order, 1, redistributeWeight);
    },
    addRow() {
      const index = weights.length;
      unlockedRows.add(index);
      if (weights.length === 0) {
        weights.push(100);
      } else {
        weights.push(0);
        api.setWeightAndRedistribute(index, 0);
      }
      return index;
    },
    balanceUnlockedRows() {
      const countUnlocked = unlockedRows.size;
      if (countUnlocked < 2) return;
      const order = count(weights.length).filter((j) => unlockedRows.has(j));
      const unlockedSum = sum(order.map((i) => weights[i]));
      const mean = Math.floor(unlockedSum / countUnlocked);
      const remnant = unlockedSum - mean * countUnlocked;
      for (const i of order) {
        weights[i] = mean;
      }
      // Distribute remaining single points to smallest first
      order.sort(compareBy((i) => weights[i]));
      distributeRemnant(order, remnant);
    },
    snapshot() {
      return {
        weights: api.getWeights(),
        lockedIndices: api.getLockedIndices(),
        unlockedIndices: api.getUnlockedIndices(),
        freedom: api.freedom,
      };
    },
  };

  // Normalize any provided initial weights to sum to 100
  if (weights.length > 0) {
    const order = count(weights.length);
    order.sort(compareBy((i) => weights[i]));
    const initialSum = sum(weights);
    const factor = initialSum === 0 ? 0 : 100 / initialSum;
    const constant = initialSum === 0 ? 100 : 0;
    distributeProportionately(order, factor, constant);
  }

  return api;
};
