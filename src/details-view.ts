// Відображення станів сторінки деталей. Від LoadState відрізняється двома речами:
// замість 'empty' є 'not-found' (такої вправи немає - повторна спроба не допоможе),
// а 'success' несе одразу вправу, коментарі й пов'язані вправи
import {
  finishDetailsLoading,
  renderDetailsFailure,
  renderDetailsPage,
  showDetailsLoading,
} from './details.js';
import type { DetailsPage } from './details.js';
import type { DetailsData } from './details-loader.js';
import { renderComments, renderRelated } from './details-sections.js';
import type { SectionView } from './details-sections.js';
import type { LoadState } from './load-state.js';

export type DetailsState =
  Exclude<LoadState<DetailsData>, { status: 'empty' }> | { status: 'not-found'; id: string | null };

export interface DetailsView {
  page: DetailsPage;
  comments: SectionView;
  related: SectionView;
  cardTemplate: HTMLTemplateElement;
  errorBox: HTMLElement; // role="alert"
  errorText: HTMLElement;
  retryButton: HTMLButtonElement;
}

export function renderDetailsState(view: DetailsView, state: DetailsState): void {
  const { page } = view;
  view.errorBox.hidden = true;
  switch (state.status) {
    case 'loading':
      page.container.replaceChildren();
      view.comments.section.hidden = true;
      view.related.section.hidden = true;
      showDetailsLoading(page);
      break;
    case 'success':
      finishDetailsLoading(page);
      renderDetailsPage({ status: 'found', item: state.data.item }, page);
      renderComments(view.comments, state.data.comments);
      renderRelated(view.related, state.data.related, view.cardTemplate);
      break;
    case 'not-found':
      finishDetailsLoading(page);
      renderDetailsPage({ status: 'not-found', id: state.id }, page);
      break;
    case 'error':
      finishDetailsLoading(page);
      renderDetailsFailure(page);
      view.errorText.textContent = state.message;
      view.retryButton.hidden = !state.canRetry;
      view.errorBox.hidden = false;
      break;
    default: {
      const unreachable: never = state;
      throw new Error(`Невідомий стан ${String(unreachable)}`);
    }
  }
}
