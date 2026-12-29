// Структуровані дані сторінки деталей: опис вправи за словником schema.org у форматі JSON-LD.
// Тип ExercisePlan (варіант 8): властивості repetitions, intensity і restPeriods збігаються
// зі стовпцями таблиці програми, яку видно на сторінці
import { SITE_URL } from './config.js';
import {
  categoryLabel,
  buildDetailsUrl,
  formatIntensity,
  formatNumber,
  pluralize,
  MINUTE_FORMS,
  SET_FORMS,
} from './format.js';
import { buildImagePath } from './images.js';
import type { Exercise, ProgramLevel } from './types/exercise.js';

type JsonLd = Record<string, unknown>;

function buildLevelPlan(level: ProgramLevel): JsonLd {
  return {
    '@type': 'ExercisePlan',
    name: level.level,
    repetitions: { '@type': 'QuantitativeValue', minValue: level.repsFrom, maxValue: level.repsTo },
    intensity: `${formatIntensity(level.intensityFrom, level.intensityTo)} від 1RM`,
    restPeriods: `${formatNumber(level.restMinutes)} ${pluralize(level.restMinutes, MINUTE_FORMS)}`,
    // окремої властивості для кількості підходів у словнику немає
    additionalVariable: `${formatNumber(level.sets)} ${pluralize(level.sets, SET_FORMS)}`,
  };
}

export function buildExerciseJsonLd(item: Exercise): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'ExercisePlan',
    name: item.title,
    description: item.description ?? undefined, // JSON.stringify пропускає undefined
    url: buildDetailsUrl(item.id, SITE_URL),
    image: new URL(buildImagePath(`${item.image}-wide`, 960), SITE_URL).href,
    inLanguage: 'uk',
    datePublished: item.addedAt,
    exerciseType: item.isBase ? 'Базова змагальна вправа' : 'Допоміжна силова вправа',
    associatedAnatomy: {
      '@type': 'AnatomicalStructure',
      name: item.muscles === '' ? categoryLabel(item.category) : item.muscles,
    },
    repetitions: item.reps,
    hasPart: item.programLevels.map(buildLevelPlan),
  };
}

// Текст формує JSON.stringify, а не склеювання рядків: лапки в назві вправи не зламають JSON.
// textContent записує його як текст, тож «</script>» у даних елемент не закриє
export function renderJsonLd(data: JsonLd): void {
  let script = document.head.querySelector<HTMLScriptElement>('script[type="application/ld+json"]');
  if (script === null) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    document.head.append(script);
  }
  script.textContent = JSON.stringify(data);
}
