// Завантаження даних сторінки деталей (варіант 8).
// Вправа й коментарі не залежать одна від одної - запитуються паралельно.
// Вправи на ту саму групу м'язів іншого рівня складності залежать від вправи:
// щоб їх запитати, треба знати її групу м'язів і рівень, тому цей запит - після отримання вправи.
//   getItem ──────┐
//   getComments ──┴► getRelatedItems(item) ──►   ≈ 2 затримки замість 3
// З ЛР14 відбір рівня виконує сервер: GET /exercises?category=...&difficulty:ne=...&id:ne=...
import type { ExerciseService } from './exercise-service.js';
import type { ExerciseComment } from './types/comment.js';
import type { Exercise } from './types/exercise.js';

export interface DetailsData {
  item: Exercise;
  // null - коментарі не завантажилися; [] - коментарів немає
  comments: readonly ExerciseComment[] | null;
  related: readonly Exercise[];
}

export const RELATED_LIMIT = 3;

// Інші вправи тієї самої групи м'язів з іншим рівнем складності, до трьох
export function selectRelated(item: Exercise, sameCategory: readonly Exercise[]): Exercise[] {
  return sameCategory
    .filter((other) => other.id !== item.id && other.difficulty !== item.difficulty)
    .slice(0, RELATED_LIMIT);
}

// Вправа обов'язкова, коментарі - ні: Promise.allSettled не відхиляється, а результат кожного
// запиту перевіряється за полем status. Помилку обов'язкового запиту функція кидає далі
// без змін: що показати користувачеві, вирішує сторінка
export async function loadDetails(
  service: ExerciseService,
  id: string,
  signal?: AbortSignal,
): Promise<DetailsData> {
  const [itemResult, commentsResult] = await Promise.allSettled([
    service.getItem(id, signal),
    service.getComments(id, signal),
  ]);
  if (itemResult.status === 'rejected') {
    throw itemResult.reason;
  }
  const item = itemResult.value;
  const related = await service.getRelatedItems(item, signal);
  return {
    item,
    comments: commentsResult.status === 'fulfilled' ? commentsResult.value : null,
    related: selectRelated(item, related),
  };
}
