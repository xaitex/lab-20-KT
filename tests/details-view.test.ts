import { beforeEach, describe, expect, it } from 'vitest';
import type { DetailsData } from '../src/details-loader.js';
import { renderDetailsState } from '../src/details-view.js';
import type { DetailsView } from '../src/details-view.js';
import { requireElement } from '../src/dom.js';
import { findExercise } from './helpers.js';
import { openDetails } from './pages.js';

const data: DetailsData = {
  item: findExercise('e1'),
  comments: [
    {
      id: 'cm1',
      exerciseId: 'e1',
      author: 'Олена',
      rating: 4,
      text: '<b>Добре</b>',
      createdAt: '2026-10-19',
    },
  ],
  related: [findExercise('e6')],
};

const box = (selector: string): HTMLElement => requireElement(selector, HTMLElement);
const list = (selector: string): HTMLUListElement => requireElement(selector, HTMLUListElement);
const template = (selector: string): HTMLTemplateElement =>
  requireElement(selector, HTMLTemplateElement);

let view: DetailsView;

beforeEach(() => {
  openDetails();
  document.head.replaceChildren();
  const description = document.createElement('meta');
  description.name = 'description';
  document.head.append(description);
  view = {
    page: {
      heading: requireElement('#details-title', HTMLHeadingElement),
      lead: box('.details__lead'),
      status: box('#details-status'),
      container: box('#details-content'),
      detailsTemplate: template('#details-template'),
      notFoundTemplate: template('#not-found-template'),
      crumbCurrent: box('#bc-current'),
      crumbCategory: box('#bc-category'),
      marks: box('#my-marks'),
      feedback: box('#feedback'),
      feedbackId: requireElement('#feedback-exercise-id', HTMLInputElement),
      backBottom: box('#back-bottom'),
    },
    comments: {
      section: box('#comments'),
      status: box('#comments-status'),
      list: list('#comments-list'),
    },
    related: {
      section: box('#related'),
      status: box('#related-status'),
      list: list('#related-list'),
    },
    cardTemplate: template('#card-template'),
    errorBox: box('#details-error'),
    errorText: box('#details-error-text'),
    retryButton: requireElement('#details-retry', HTMLButtonElement),
  };
});

describe('renderDetailsState', () => {
  it('успіх: характеристики, програма, коментарі, схожі вправи й позначки', () => {
    renderDetailsState(view, { status: 'success', data });
    expect(view.page.heading.textContent).toBe(data.item.title);
    expect(view.page.container.querySelectorAll('tbody tr')).toHaveLength(3);
    expect(view.page.marks.hidden).toBe(false);
    expect(view.page.feedbackId.value).toBe('e1');
    expect(view.related.list.querySelector('.card')?.id).toBe('exercise-e6');
    expect(view.comments.list.querySelector('.comment__text')?.textContent).toBe('<b>Добре</b>');
  });

  it('успіх: заголовок вкладки, опис, канонічна адреса й JSON-LD - з даних вправи', () => {
    renderDetailsState(view, { status: 'success', data });
    renderDetailsState(view, { status: 'success', data }); // повтор не дублює елементів
    expect(document.title).toContain(data.item.title);
    const { content } = requireElement('meta[name="description"]', HTMLMetaElement, document.head);
    expect(content).toContain(data.item.title);
    expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    const scripts = document.head.querySelectorAll('script[type="application/ld+json"]');
    expect(scripts).toHaveLength(1);
    expect(JSON.parse(scripts[0]?.textContent ?? '')).toMatchObject({
      '@type': 'ExercisePlan',
      name: data.item.title,
      repetitions: 25,
    });
  });

  it('вправа з форми без програми й біомеханіки показує пояснення', () => {
    const item = { ...data.item, programLevels: [], biomechanics: [], description: null };
    renderDetailsState(view, { status: 'success', data: { item, comments: [], related: [] } });
    const text = view.page.container.textContent;
    expect(text).toContain('Опису ще немає.');
    expect(text).toContain('ще не складено');
    expect(view.comments.status.textContent).toBe('Коментарів поки немає');
    expect(view.related.status.hidden).toBe(false);
  });

  it('збій коментарів - не те саме, що їх відсутність', () => {
    renderDetailsState(view, { status: 'success', data: { ...data, comments: null } });
    expect(view.comments.status.textContent).toBe('Коментарі тимчасово недоступні');
  });

  it('завантаження ховає все, що залежить від вправи', () => {
    renderDetailsState(view, { status: 'loading' });
    expect(view.page.container.getAttribute('aria-busy')).toBe('true');
    expect(view.page.marks.hidden).toBe(true);
    expect(view.page.feedback.hidden).toBe(true);
    expect(view.comments.section.hidden).toBe(true);
  });

  it.each([
    ['x9', 'Вправи з ідентифікатором «x9» немає'],
    [null, 'не вказано ідентифікатор'],
  ])('вправи %s немає: пояснення й заборона індексації', (id, message) => {
    renderDetailsState(view, { status: 'not-found', id });
    expect(view.page.container.textContent).toContain(message);
    expect(document.head.querySelector('meta[name="robots"]')).toHaveProperty('content', 'noindex');
    expect(view.page.marks.hidden).toBe(true);
  });

  it('помилка: повідомлення й кнопка повтору', () => {
    renderDetailsState(view, { status: 'error', message: 'Збій', canRetry: true });
    expect(view.errorBox.hidden).toBe(false);
    expect(view.errorText.textContent).toBe('Збій');
    expect(view.retryButton.hidden).toBe(false);
    expect(view.page.heading.textContent).toBe('Не вдалося завантажити вправу');
  });
});
