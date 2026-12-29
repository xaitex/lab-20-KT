// Єдине місце, де створюється сервіс даних і де імпортуються модулі даних.
// Сторінки отримують об'єкт з інтерфейсом ExerciseService і не знають, звідки дані
import { comments } from './comments-data.js';
import { API_BASE_URL } from './config.js';
import type { DataSource } from './config.js';
import { exercises } from './data.js';
import type { ExerciseService } from './exercise-service.js';
import { createHttpService } from './http-service.js';
import { createMockService, readMockOptions } from './mock-service.js';
import { withRetry } from './retry.js';

// search - рядок запиту адреси сторінки: режим налагодження імітації (?delay=500&failureRate=0.5).
// Обидва джерела обгорнуто withRetry: кожна спроба має тайм-аут, тимчасові збої API повторюються
export function createService(source: DataSource, search: string = ''): ExerciseService {
  const service =
    source === 'api'
      ? createHttpService(API_BASE_URL)
      : createMockService(exercises, comments, readMockOptions(search));
  return withRetry(service);
}
