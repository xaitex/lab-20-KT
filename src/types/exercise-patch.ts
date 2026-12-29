import type { NewExercise } from './exercise.js';

// Часткова зміна вправи - тіло запиту PATCH: лише поля, які треба змінити
export type ExercisePatch = Partial<NewExercise>;
