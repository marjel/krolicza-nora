import { Component, inject } from '@angular/core';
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

  protected openImageLibrary(): void {
    this.imageLibrary.open().subscribe();
  }

  private resolveBreadcrumbs(url: string, navigation: NavigationContent): Observable<BreadcrumbItem[]> {
    const path = this.cleanPath(url);
    const homeLabel = navigation.main[0]?.label ?? 'Krolicza Nora';

    if (path === '/') {
      return of([{ label: homeLabel }]);
    }

    if (path.startsWith('/sklep/produkt/')) {
      const productId = path.split('/').at(-1) ?? '';

      return this.contentApi.getProduct(productId).pipe(
        map((product) => {
          const categoryPath = `/sklep/kategoria/${product.categorySlug}`;
          const categoryTrail = this.findTrail(navigation.main, categoryPath) ?? this.findTrail(navigation.main, '/sklep') ?? [];

          return this.finalizeTrail([...this.ensureHome(categoryTrail, homeLabel), { label: product.name }]);
        }),
      );
    }

    const navigationTrail = this.findTrail([...navigation.main, ...navigation.utility], path);

    if (navigationTrail) {
      return of(this.finalizeTrail(this.ensureHome(navigationTrail, homeLabel)));
    }

    const manualTrail = this.manualTrail(path);

    return of(this.finalizeTrail(this.ensureHome(manualTrail, homeLabel)));
  }

  private cleanPath(url: string): string {
    const path = url.split('?')[0].split('#')[0];

    return path || '/';
  }

  private findTrail(links: NavLink[], path: string): BreadcrumbItem[] | undefined {
    for (const link of links) {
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

  private manualTrail(path: string): BreadcrumbItem[] {
    const labels: Record<string, string> = {
      '/koszyk': 'Koszyk',
      '/zamowienie': 'Zamowienie',
    };

    return [{ label: labels[path] ?? 'Strona' }];
  }
}
