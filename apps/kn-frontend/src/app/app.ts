import { Component, HostListener, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationSkipped, NavigationStart, Router, RouterOutlet } from '@angular/router';

import { AccessibilityPanelComponent } from './layout/accessibility-panel/accessibility-panel.component';
import { BreadcrumbsComponent } from './layout/breadcrumbs/breadcrumbs.component';
import { ShellTextService } from './layout/shell-text.service';
import { SiteFooterComponent } from './layout/site-footer/site-footer.component';
import { SiteHeaderComponent } from './layout/site-header/site-header.component';
import { PreloaderComponent } from './shared/preloader/preloader.component';
import { CookieConsentComponent } from './shared/cookie-consent/cookie-consent.component';

@Component({
  selector: 'app-root',
  imports: [AccessibilityPanelComponent, BreadcrumbsComponent, CookieConsentComponent, PreloaderComponent, RouterOutlet, SiteFooterComponent, SiteHeaderComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly router = inject(Router);
  protected readonly text = inject(ShellTextService).text;
  protected readonly previewImage = signal<{ src: string; alt: string } | null>(null);
  protected readonly routeLoading = signal(false);

  constructor() {
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.routeLoading.set(true);
      } else if (event instanceof NavigationEnd || event instanceof NavigationCancel || event instanceof NavigationError || event instanceof NavigationSkipped) {
        this.routeLoading.set(false);
      }
    });
  }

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
