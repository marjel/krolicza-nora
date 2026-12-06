import { DestroyRef, Directive, ElementRef, afterNextRender, inject, signal } from '@angular/core';

/**
 * Tells whether a height-capped row container (tags, filters) hides some of its content,
 * so a "show all" button is offered only when something is actually cut off.
 */
@Directive({
  selector: '[appRowsOverflow]',
  exportAs: 'rowsOverflow',
})
export class RowsOverflowDirective {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly overflowing = signal(false);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const check = () => this.overflowing.set(this.host.scrollHeight > this.host.clientHeight + 2);
      check();
      if (typeof ResizeObserver === 'undefined') return;
      const resize = new ResizeObserver(check);
      resize.observe(this.host);
      const mutations = new MutationObserver(check);
      mutations.observe(this.host, { childList: true, subtree: true });
      destroyRef.onDestroy(() => {
        resize.disconnect();
        mutations.disconnect();
      });
    });
  }
}
