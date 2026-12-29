// Коментар атлета до вправи (варіант 8): допоміжні дані сторінки деталей.
// Завантажуються окремим запитом паралельно з самою вправою
export interface ExerciseComment {
  readonly id: string;
  exerciseId: string;
  author: string;
  rating: number; // 1-5
  text: string;
  createdAt: string; // РРРР-ММ-ДД
}
