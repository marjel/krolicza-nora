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
 * contacts as the main buttons of "Pilna pomoc". Reloaded after every CMS save.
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
}
