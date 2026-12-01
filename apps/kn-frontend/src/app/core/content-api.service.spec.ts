import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { NavLink, NavigationContent } from './cms-content';
import { ContentApiService } from './content-api.service';

/** The API is unavailable: every request fails, so navigation is built from fallbacks and code. */
function loadNavigation(): NavLink[] {
  const service = TestBed.inject(ContentApiService);
  const http = TestBed.inject(HttpTestingController);
  let navigation: NavigationContent | undefined;
  service.getNavigation().subscribe((value) => (navigation = value));
  for (let round = 0; round < 5; round++) {
    const pending = http.match(() => true);
    if (!pending.length) break;
    pending.forEach((request) => request.flush(null, { status: 503, statusText: 'Unavailable' }));
  }
  return navigation!.main;
}

describe('ContentApiService navigation', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  });

  it('places "Fundacja" in the main menu between "Królicza Nora" and "Blog"', () => {
    const main = loadNavigation();
    expect(main.map((link) => link.path)).toEqual(['__search', '/', '/fundacja', '/blog', '/adopcje']);
    expect(main[2].label).toBe('Fundacja');
    expect(main[1].children?.some((link) => link.path === '/fundacja')).toBe(false);
  });

  it('lists Cel, Statut, Dane and Petycje under Fundacja', () => {
    expect(loadNavigation()[2].children?.map((link) => link.label)).toEqual(['Cel', 'Statut', 'Dane', 'Petycje']);
  });
});
