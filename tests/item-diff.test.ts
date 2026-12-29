import { describe, expect, it } from 'vitest';
import { diffItem, EDITABLE_FIELDS, isEmptyPatch } from '../src/item-diff.js';
import { mergeDraft, toNewExercise } from '../src/item-draft.js';
import { draft, findExercise } from './helpers.js';

const sample = findExercise('e1');

describe('diffItem', () => {
  it('для копії з тими самими значеннями різниця порожня', () => {
    expect(isEmptyPatch(diffItem(sample, structuredClone(sample)))).toBe(true);
  });

  it('містить лише змінене поле', () => {
    const patch = diffItem(sample, { ...sample, reps: 30 });
    expect(patch).toEqual({ reps: 30 });
    expect(isEmptyPatch(patch)).toBe(false);
  });

  it('помічає зміну у вкладеному масиві', () => {
    expect(diffItem(sample, { ...sample, biomechanics: [] })).toEqual({ biomechanics: [] });
  });

  it('порівнює всі поля моделі, крім id', () => {
    const fields = Object.keys(sample).filter((name) => name !== 'id');
    expect([...EDITABLE_FIELDS].sort()).toEqual(fields.sort());
  });
});

describe('чернетка з форми', () => {
  it('mergeDraft бере решту полів з вихідної вправи: програма не зникає', () => {
    const merged = mergeDraft(sample, { ...sample, description: null });
    expect(diffItem(sample, merged)).toEqual({ description: null });
    expect(merged.programLevels).toHaveLength(3);
  });

  it('toNewExercise доповнює нову вправу типовими значеннями', () => {
    expect(toNewExercise(draft)).toMatchObject({
      ...draft,
      image: 'default',
      available: true,
      programLevels: [],
    });
  });
});
