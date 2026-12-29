// Повний об'єкт моделі з даних форми: у формі є не всі поля вправи
import type { Exercise, ExerciseDraft, NewExercise } from './types/exercise.js';

// Значення полів, яких немає у формі, для нової вправи. json-server не приймає файли,
// тож зображення - типове: набір файлів images/default-<ширина>.webp
const DEFAULT_FIELDS: Omit<NewExercise, keyof ExerciseDraft> = {
  image: 'default',
  imageAlt: 'Ряди гантелей на стійках у залі для силового тренування',
  imageCaption: '',
  biomechanics: [],
  muscles: '',
  equipment: '',
  available: true,
  programLevels: [],
};

export function toNewExercise(draft: ExerciseDraft): NewExercise {
  return { ...DEFAULT_FIELDS, ...draft };
}

// Поля, яких немає у формі, беруться з вихідної вправи: інакше різниця «стерла» б
// програму за рівнями, біомеханіку чи зображення
export function mergeDraft(original: Exercise, draft: ExerciseDraft): Exercise {
  return { ...original, ...draft };
}
