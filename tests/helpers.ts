// Спільні дані й засоби підготовки для тестів
import { exercises } from '../src/data.js';
import type { FetchFn } from '../src/http-service.js';
import type { Exercise, ExerciseDraft } from '../src/types/exercise.js';

export function findExercise(id: string): Exercise {
  const item = exercises.find((exercise) => exercise.id === id);
  if (item === undefined) {
    throw new Error(`У даних немає вправи ${id}`);
  }
  return item;
}

export const draft: ExerciseDraft = {
  title: 'Підйом штанги на біцепс',
  code: 'BC-001',
  category: 'arms',
  difficulty: 'beginner',
  sets: 3,
  reps: 36,
  addedAt: '2026-12-10',
  description: null,
  isBase: false,
};

export function toFormData(fields: Readonly<Record<string, string>>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    data.append(name, value);
  }
  return data;
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

export interface FakeCall {
  method: string | undefined;
  url: string;
  body: unknown;
  accept: string | null;
  contentType: string | null;
}

// Замість мережі: reply отримує номер запиту від 1 і повертає відповідь або кидає помилку.
// Виняток усередині new Promise стає відхиленням, як у справжнього fetch
export function fakeFetch(reply: (attempt: number) => Response): {
  fetchFn: FetchFn;
  calls: FakeCall[];
} {
  const calls: FakeCall[] = [];
  const fetchFn: FetchFn = (input, init) =>
    new Promise((resolve) => {
      const headers = new Headers(init?.headers);
      calls.push({
        method: init?.method,
        url: input instanceof Request ? input.url : new URL(input).href,
        body: init?.body ?? null,
        accept: headers.get('Accept'),
        contentType: headers.get('Content-Type'),
      });
      init?.signal?.throwIfAborted();
      resolve(reply(calls.length));
    });
  return { fetchFn, calls };
}
