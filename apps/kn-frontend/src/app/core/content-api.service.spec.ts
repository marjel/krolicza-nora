import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { NavLink, NavigationContent } from './cms-content';
import { ContentApiService } from './content-api.service';

/** Answers every pending request: petitions with the given status, everything else with 503 (fallbacks). */
function flushAll(http: HttpTestingController, petitionsStatus: number): void {
  for (let round = 0; round < 5; round++) {
    const pending = http.match(() => true);
    if (!pending.length) return;
    for (const request of pending) {
      if (request.request.url.endsWith('/petitions') && petitionsStatus === 200) {
        request.flush({ items: [], page: 1, pageSize: 1, total: 0 });
      } else {
        request.flush(null, { status: petitionsStatus === 200 ? 503 : petitionsStatus, statusText: 'Unavailable' });
      }
    }
  }
}

function loadNavigation(petitionsStatus: number): NavLink[] {
  const service = TestBed.inject(ContentApiService);
  let navigation: NavigationContent | undefined;
  service.getNavigation().subscribe((value) => (navigation = value));
  flushAll(TestBed.inject(HttpTestingController), petitionsStatus);
  return navigation!.main;
}

describe('ContentApiService navigation', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  });

  it('places "Fundacja" in the main menu between "Królicza Nora" and "Blog"', () => {
    const main = loadNavigation(404);
    expect(main.map((link) => link.path)).toEqual(['__search', '/', '/fundacja', '/blog', '/adopcje']);
    expect(main[2].label).toBe('Fundacja');
    expect(main[1].children?.some((link) => link.path === '/fundacja')).toBe(false);
  });

  it('lists Petycje under Fundacja only when the petitions module is enabled', () => {
    expect(loadNavigation(404)[2].children?.map((link) => link.path)).toEqual(['/fundacja/cel', '/fundacja/statut', '/fundacja/dane']);
    expect(loadNavigation(200)[2].children?.map((link) => link.label)).toEqual(['Cel', 'Statut', 'Dane', 'Petycje']);
  });
});
