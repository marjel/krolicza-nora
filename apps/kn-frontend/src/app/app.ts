import { Component, HostListener, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { AccessibilityPanelComponent } from './layout/accessibility-panel/accessibility-panel.component';
import { BreadcrumbsComponent } from './layout/breadcrumbs/breadcrumbs.component';
import { ShellTextService } from './layout/shell-text.service';
import { SiteFooterComponent } from './layout/site-footer/site-footer.component';
import { SiteHeaderComponent } from './layout/site-header/site-header.component';

@Component({
  selector: 'app-root',
  imports: [AccessibilityPanelComponent, BreadcrumbsComponent, RouterOutlet, SiteFooterComponent, SiteHeaderComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly text = inject(ShellTextService).text;
  protected readonly previewImage = signal<{ src: string; alt: string } | null>(null);

  @HostListener('document:click', ['$event'])
  protected openImagePreviewFromContent(event: MouseEvent): void {
    const target = event.target;
    if (!(target instanceof HTMLImageElement)) return;
    if (!target.closest('main')) return;
    if (target.closest('button, a, .image-preview-backdrop, .content-media-preview-backdrop')) return;
    this.previewImage.set({ src: target.currentSrc || target.src, alt: target.alt || 'Zdjęcie' });
  }

  @HostListener('document:keydown.escape')
  protected closeImagePreview(): void {
    this.previewImage.set(null);
  }
}
