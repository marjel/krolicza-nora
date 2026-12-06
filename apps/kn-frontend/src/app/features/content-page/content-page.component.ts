import { Component, computed, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { combineLatest, filter, map, startWith, switchMap } from 'rxjs';

import { CmsRefreshService } from '../../core/cms-refresh.service';
import { ContentApiService } from '../../core/content-api.service';
import { DEFAULT_PAGES } from '../../core/default-pages';
import { isEmptyCmsPage } from '../../core/empty-page';
import { UnderConstructionComponent } from './under-construction.component';
import { SitePageTemplateComponent } from './templates/site-page-template.component';
import { AdoptionsPageTemplateComponent } from './templates/adoptions-page-template.component';
import { AnnouncementsPageTemplateComponent } from './templates/announcements-page-template.component';
import { ArticlePageTemplateComponent } from './templates/article-page-template.component';
import { BlogPageTemplateComponent } from './templates/blog-page-template.component';
import { ContactPageTemplateComponent } from './templates/contact-page-template.component';
import { FundraisersPageTemplateComponent } from './templates/fundraisers-page-template.component';
import { TransferPageTemplateComponent } from './templates/transfer-page-template.component';
import { SocialPageTemplateComponent } from './templates/social-page-template.component';
import { HomePageTemplateComponent } from './templates/home-page-template.component';
import { VideoPageTemplateComponent } from './templates/video-page-template.component';

@Component({
  selector: 'app-content-page',
  imports: [
    MatIconModule,
    SitePageTemplateComponent,
    AdoptionsPageTemplateComponent,
    AnnouncementsPageTemplateComponent,
    ArticlePageTemplateComponent,
    BlogPageTemplateComponent,
    ContactPageTemplateComponent,
    FundraisersPageTemplateComponent,
    SocialPageTemplateComponent,
    TransferPageTemplateComponent,
    UnderConstructionComponent,
    HomePageTemplateComponent,
    VideoPageTemplateComponent,
  ],
  templateUrl: './content-page.component.html',
})
export class ContentPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly contentApi = inject(ContentApiService);
  private readonly cmsRefresh = inject(CmsRefreshService);

  protected readonly content = toSignal(
    combineLatest([
      this.route.data,
      this.router.events.pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        startWith(null),
        map(() => this.router.url),
      ),
      toObservable(this.cmsRefresh.revision),
    ]).pipe(
      // A route can fix the template (e.g. the social media page), whatever the CMS page says.
      // Some pages have default content in code, used while their CMS page is still empty.
      switchMap(([data, url]) =>
        this.contentApi.getPage(this.resolveSlug(data['cmsSlug'], url)).pipe(
          map((page) => (data['template'] ? { ...page, template: String(data['template']) } : page)),
          map((page) => (isEmptyCmsPage(page) && DEFAULT_PAGES[page.slug] ? DEFAULT_PAGES[page.slug] : page)),
        ),
      ),
    ),
    { initialValue: { slug: '', template: 'site', eyebrow: '', title: '', body: '', sections: [] } },
  );

  /** Pages added to the menu before the editors filled them in show an "under construction" notice. */
  protected readonly isEmpty = computed(() => isEmptyCmsPage(this.content()));
  protected readonly emptyPageTitle = computed(() => this.route.snapshot.title ?? this.content().title);

  private resolveSlug(configuredSlug: unknown, url: string): string {
    if (configuredSlug) return String(configuredSlug);
    return url.split(/[?#]/)[0].split('/').filter(Boolean).at(-1) ?? 'home';
  }
}
