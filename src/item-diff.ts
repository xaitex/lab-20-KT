// Різниця між вихідною й відредагованою вправою: у PATCH потрапляють лише змінені поля,
// тож збереження не перезапише поле, яке тим часом змінив інший адміністратор
import type { Exercise, NewExercise } from './types/exercise.js';
import type { ExercisePatch } from './types/exercise-patch.js';

// Усі поля моделі, крім id
export const EDITABLE_FIELDS: readonly (keyof NewExercise)[] = [
  'title',
  'code',
  'category',
  'difficulty',
  'reps',
  'sets',
  'addedAt',
  'image',
  'imageAlt',
  'imageCaption',
  'description',
  'biomechanics',
  'muscles',
  'equipment',
  'isBase',
  'available',
  'programLevels',
];

// Масиви biomechanics і programLevels порівнюються за вмістом, а не за посиланням
function isSameValue(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

// Параметр типу K зв'язує ключ і значення. Без нього patch[key] = edited[key] не компілюється
// (TS2322): праворуч - об'єднання типів усіх полів, а ліворуч - поле, яке може бути будь-яким
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters -- K потрібен тілу функції: він пов'язує тип поля з обох боків присвоєння
function copyField<K extends keyof NewExercise>(
  patch: ExercisePatch,
  source: NewExercise,
  key: K,
): void {
  patch[key] = source[key];
}

export function diffItem(original: Exercise, edited: NewExercise): ExercisePatch {
  const patch: ExercisePatch = {};
  for (const key of EDITABLE_FIELDS) {
    if (!isSameValue(original[key], edited[key])) {
      copyField(patch, edited, key);
    }
  }
  return patch;
}

export function isEmptyPatch(patch: ExercisePatch): boolean {
  return Object.keys(patch).length === 0;
}
