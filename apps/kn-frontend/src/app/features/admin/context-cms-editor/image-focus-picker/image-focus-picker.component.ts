import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export interface ImageFocus {
  x: number;
  y: number;
}

/**
 * Shows the whole photo; a click (or arrow keys) sets the point that must stay visible when
 * the photo is cropped. Two previews show the result in a wide and a tall frame.
 */
@Component({
  selector: 'app-image-focus-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="focus-picker">
      <button
        type="button"
        class="focus-picker-photo"
        [attr.aria-label]="'Kadr zdjęcia' + (alt() ? ' ' + alt() : '') + ': kliknij miejsce, które ma być zawsze widoczne, albo użyj strzałek'"
        (click)="pick($event)"
        (keydown)="nudge($event)"
      >
        <img [src]="src()" [alt]="alt()" />
        <span class="focus-picker-dot" aria-hidden="true" [style.left.%]="x()" [style.top.%]="y()"></span>
      </button>
      <div class="focus-picker-previews" aria-hidden="true">
        <span class="focus-picker-preview is-wide"><img [src]="src()" alt="" [style.object-position]="position()" /></span>
        <span class="focus-picker-preview is-tall"><img [src]="src()" alt="" [style.object-position]="position()" /></span>
      </div>
      <p class="focus-picker-hint">Kliknij na zdjęciu miejsce, które ma być zawsze widoczne (np. pyszczek). Małe podglądy pokazują, jak zdjęcie zostanie przycięte.</p>
    </div>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
      container-type: inline-size;
    }

    .focus-picker {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 6rem;
      gap: 0.75rem;
      align-items: start;
    }

    .focus-picker-photo {
      position: relative;
      display: block;
      width: fit-content;
      max-width: 100%;
      padding: 0;
      border: 0;
      background: none;
      cursor: crosshair;
    }

    .focus-picker-photo img {
      display: block;
      max-width: 100%;
      max-height: 18rem;
      height: auto;
    }

    .focus-picker-dot {
      position: absolute;
      width: 1.25rem;
      height: 1.25rem;
      border: 3px solid #fff;
      border-radius: 50%;
      background: var(--color-accent, #e8692a);
      box-shadow: 0 0 0 1px rgb(0 0 0 / 0.5), 0 1px 4px rgb(0 0 0 / 0.4);
      transform: translate(-50%, -50%);
      pointer-events: none;
    }

    .focus-picker-previews {
      display: grid;
      gap: 0.5rem;
    }

    .focus-picker-preview {
      display: block;
      overflow: hidden;
      border-radius: 6px;
      background: var(--color-surface-muted, #eee);
    }

    .focus-picker-preview.is-wide {
      aspect-ratio: 16 / 9;
    }

    .focus-picker-preview.is-tall {
      aspect-ratio: 4 / 5;
    }

    .focus-picker-preview img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    /* Narrow card (e.g. rabbit photos): previews go under the photo, side by side. */
    @container (max-width: 26rem) {
      .focus-picker {
        grid-template-columns: minmax(0, 1fr);
      }

      .focus-picker-photo {
        justify-self: center;
      }

      .focus-picker-previews {
        grid-template-columns: 16fr 7.2fr;
        max-width: 16rem;
        align-items: start;
      }
    }

    .focus-picker-hint {
      grid-column: 1 / -1;
      margin: 0;
      color: var(--color-text-muted, #666);
      font-size: 0.8rem;
    }
  `,
})
export class ImageFocusPickerComponent {
  readonly src = input.required<string>();
  readonly alt = input<string | null | undefined>('');
  readonly x = input<number, number | null | undefined>(50, { transform: (value) => value ?? 50 });
  readonly y = input<number, number | null | undefined>(50, { transform: (value) => value ?? 50 });
  readonly focusChange = output<ImageFocus>();

  protected position(): string {
    return `${this.x()}% ${this.y()}%`;
  }

  protected pick(event: MouseEvent): void {
    if (event.detail === 0) return; // Enter/Space: keep the point
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    if (!box.width || !box.height) return;
    this.focusChange.emit({
      x: clampPercent(((event.clientX - box.left) / box.width) * 100),
      y: clampPercent(((event.clientY - box.top) / box.height) * 100),
    });
  }

  protected nudge(event: KeyboardEvent): void {
    const steps: Record<string, [number, number]> = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] };
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    this.focusChange.emit({ x: clampPercent(this.x() + step[0]), y: clampPercent(this.y() + step[1]) });
  }
}

function clampPercent(value: number): number {
  return Math.round(Math.min(100, Math.max(0, value)));
}
