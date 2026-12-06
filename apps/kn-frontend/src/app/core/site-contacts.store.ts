import { Injectable, computed, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { combineLatest, switchMap } from 'rxjs';

import { CmsRefreshService } from './cms-refresh.service';
import { ContentApiService } from './content-api.service';
import { LanguageStore } from './language.store';
import { socialProfilesFrom } from './social-profiles';

/** CMS pages that hold contact data reused across the site. */
export const SOCIAL_PAGE_PATH = '/media-spolecznosciowe';
export const URGENT_PAGE_PATH = '/pilna-pomoc';

/**
 * Social profiles and urgent help contacts for the footer and other shared places.
 * Both are edited in the CMS: profiles as sections of "Media społecznościowe",
 * contacts as the main buttons of "Pilna pomoc". The footer band also takes its heading
 * (the page's eyebrow) and its sentence (the first paragraph) from "Pilna pomoc".
 * Reloaded after every CMS save.
 */
@Injectable({ providedIn: 'root' })
export class SiteContactsStore {
  private readonly contentApi = inject(ContentApiService);
  private readonly trigger = combineLatest([
    toObservable(inject(LanguageStore).activeLanguage),
    toObservable(inject(CmsRefreshService).revision),
  ]);

  private readonly socialPage = toSignal(this.trigger.pipe(switchMap(() => this.contentApi.getPage('media-spolecznosciowe'))));
  private readonly urgentPage = toSignal(this.trigger.pipe(switchMap(() => this.contentApi.getPage('pilna-pomoc'))));

  readonly socialProfiles = computed(() => socialProfilesFrom(this.socialPage()?.sections ?? []));
  readonly urgentContacts = computed(() => this.urgentPage()?.main?.buttons ?? []);
  readonly urgentTitle = computed(() => this.urgentPage()?.eyebrow?.trim() ?? '');
  readonly urgentLead = computed(() => firstParagraphText(this.urgentPage()?.main?.body || this.urgentPage()?.body));
}

/** Plain text of the first non-empty paragraph of CMS HTML (for a one-line summary). */
export function firstParagraphText(html: string | null | undefined): string {
  for (const match of (html ?? '').matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)) {
    const text = match[1]
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;|&#160;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/\s+/g, ' ')
      .trim();
    if (text) return text;
  }
  return '';
}
