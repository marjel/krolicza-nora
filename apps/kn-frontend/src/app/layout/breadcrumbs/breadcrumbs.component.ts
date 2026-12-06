import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { Observable, filter, map, of, startWith, switchMap } from 'rxjs';

import { NavLink, NavigationContent } from '../../core/cms-content';
import { ContentApiService } from '../../core/content-api.service';
import { AuthStore } from '../../core/auth.store';
import { ContextCmsEditorService } from '../../features/admin/context-cms-editor/context-cms-editor.service';
import { ImageLibraryService } from '../../shared/image-library-dialog/image-library.service';

interface BreadcrumbItem {
  label: string;
  path?: string;
}

@Component({
  selector: 'app-breadcrumbs',
  imports: [MatButtonModule, MatIconModule, RouterLink],
  templateUrl: './breadcrumbs.component.html',
  styleUrl: './breadcrumbs.component.css',
})
export class BreadcrumbsComponent {
  private readonly router = inject(Router);
  private readonly contentApi = inject(ContentApiService);
  protected readonly auth = inject(AuthStore);
  protected readonly cmsEditor = inject(ContextCmsEditorService);
  protected readonly imageLibrary = inject(ImageLibraryService);
  protected readonly currentPath = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      startWith(null),
      map(() => this.cleanPath(this.router.url)),
    ),
    { initialValue: this.cleanPath(this.router.url) },
  );

  protected readonly breadcrumbs = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      startWith(null),
      map(() => this.router.url),
      switchMap((url) => this.contentApi.getNavigation().pipe(switchMap((navigation) => this.resolveBreadcrumbs(url, navigation)))),
    ),
    { initialValue: [] as BreadcrumbItem[] },
  );

  /**
   * Subpages (e.g. Interwencje, Petycje) get a "back to the section" link at the top left.
   * Its label is the parent's menu label, so it follows the CMS menu. Pages that have their
   * own back link (blog articles, rabbit listings) set `ownBackLink` in their route data.
   */
  protected readonly parentLink = computed(() => {
    this.currentPath();
    const trail = this.breadcrumbs();
    if (trail.length < 3 || this.leafRouteData()['ownBackLink']) return null;
    const parent = trail[trail.length - 2];
    return parent.path && parent.path !== '/' ? parent : null;
  });

  protected openImageLibrary(): void {
    this.imageLibrary.open().subscribe();
  }

  private resolveBreadcrumbs(url: string, navigation: NavigationContent): Observable<BreadcrumbItem[]> {
    const path = this.cleanPath(url);
    const homeLabel = navigation.main.find((item) => this.cleanPath(item.path) === '/')?.label ?? 'Kr\u00f3licza Nora';

    if (path === '/') {
      return of([{ label: homeLabel }]);
    }

    const navigationTrail = this.findTrail([...navigation.main, ...navigation.utility], path);

    if (navigationTrail) {
      return of(this.finalizeTrail(this.ensureHome(navigationTrail, homeLabel)));
    }

    const adoptionTrail = this.resolveAdoptionTrail(path, navigation, homeLabel);
    if (adoptionTrail) {
      return adoptionTrail;
    }

    const manualTrail = this.manualTrail(path);

    return of(this.finalizeTrail(this.ensureHome(manualTrail, homeLabel)));
  }

  private leafRouteData(): Record<string, unknown> {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) route = route.firstChild;
    return route.data;
  }

  private cleanPath(url: string): string {
    const path = url.split('?')[0].split('#')[0];

    return path || '/';
  }

  private findTrail(links: NavLink[], path: string): BreadcrumbItem[] | undefined {
    for (const link of links) {
      if (link.path.startsWith('__')) continue;
      const linkPath = this.cleanPath(link.path);

      if (linkPath === path) {
        return [{ label: link.label, path: linkPath }];
      }

      if (link.children) {
        const childTrail = this.findTrail(link.children, path);

        if (childTrail) {
          return [{ label: link.label, path: linkPath }, ...childTrail];
        }
      }
    }

    return undefined;
  }

  private ensureHome(trail: BreadcrumbItem[], homeLabel: string): BreadcrumbItem[] {
    if (trail[0]?.path === '/') {
      return trail;
    }

    return [{ label: homeLabel, path: '/' }, ...trail];
  }

  private finalizeTrail(trail: BreadcrumbItem[]): BreadcrumbItem[] {
    return trail.map((item, index) => (index === trail.length - 1 ? { label: item.label } : item));
  }

  private resolveAdoptionTrail(path: string, navigation: NavigationContent, homeLabel: string): Observable<BreadcrumbItem[]> | null {
    if (!path.startsWith('/adopcje/kroliczki/')) {
      return null;
    }

    const slug = path.split('/').filter(Boolean).at(-1);
    if (!slug) {
      return null;
    }

    const links = [...navigation.main, ...navigation.utility];
    const adoptionsLabel = this.findLabel(links, '/adopcje') ?? 'Adopcje/Pomoc';
    const listingsLabel = this.findLabel(links, '/adopcje/kroliczki') ?? 'Kr\u00f3liczki do adopcji';

    return this.contentApi.getAdoption(slug).pipe(
      map((listing) => this.finalizeTrail(this.ensureHome([
        { label: adoptionsLabel, path: '/adopcje' },
        { label: listingsLabel, path: '/adopcje/kroliczki' },
        { label: listing.names?.length ? listing.names.join(', ') : listing.title },
      ], homeLabel))),
    );
  }

  private findLabel(links: NavLink[], path: string): string | undefined {
    for (const link of links) {
      if (this.cleanPath(link.path) === path) {
        return link.label;
      }

      const childLabel = link.children ? this.findLabel(link.children, path) : undefined;
      if (childLabel) {
        return childLabel;
      }
    }

    return undefined;
  }

  /** Pages outside the menu (e.g. "Pilna pomoc") use their route title. */
  private manualTrail(path: string): BreadcrumbItem[] {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) route = route.firstChild;
    return [{ label: route.title || 'Strona', path }];
  }
}
