import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, HostListener, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { UiPreferencesStore } from '../../core/ui-preferences.store';

/** Round "back to top" button in the bottom-right corner, shown once the page is scrolled down. */
@Component({
  selector: 'app-back-to-top',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="back-to-top"
      [class.is-visible]="visible()"
      [attr.tabindex]="visible() ? null : -1"
      [attr.aria-hidden]="visible() ? null : true"
      aria-label="Przewiń do góry strony"
      (click)="scrollToTop()"
    >
      <mat-icon aria-hidden="true">arrow_upward</mat-icon>
    </button>
  `,
  styles: `
    .back-to-top {
      position: fixed;
      right: 0.75rem;
      bottom: 1rem;
      z-index: 50;
      display: grid;
      place-items: center;
      width: 2.8rem;
      height: 2.8rem;
      padding: 0;
      border: var(--line-card);
      border-radius: 50%;
      background: var(--color-card);
      box-shadow: var(--shadow-sm);
      color: var(--color-primary);
      cursor: pointer;
      opacity: 0;
      pointer-events: none;
      transform: translateY(0.5rem);
      transition:
        opacity var(--duration-base, 0.25s) ease,
        transform var(--duration-base, 0.25s) ease;
    }

    .back-to-top.is-visible {
      opacity: 1;
      pointer-events: auto;
      transform: none;
    }

    .back-to-top:hover {
      background: var(--color-surface-muted);
    }

    .back-to-top:focus-visible {
      outline: 2px solid var(--color-focus);
      outline-offset: 3px;
    }

    .back-to-top mat-icon {
      width: 1.35rem;
      height: 1.35rem;
      font-size: 1.35rem;
      line-height: 1;
    }

    @media (max-width: 720px) {
      .back-to-top {
        bottom: max(1rem, env(safe-area-inset-bottom));
      }
    }
  `,
})
export class BackToTopComponent {
  private readonly document = inject(DOCUMENT);
  private readonly ui = inject(UiPreferencesStore);
  protected readonly visible = signal(false);

  @HostListener('window:scroll')
  protected onScroll(): void {
    this.visible.set((this.document.defaultView?.scrollY ?? 0) > 400);
  }

  protected scrollToTop(): void {
    const view = this.document.defaultView;
    const reduce = this.ui.reducedMotion() || view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    view?.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    this.document.getElementById('main-content')?.focus({ preventScroll: true });
  }
}
