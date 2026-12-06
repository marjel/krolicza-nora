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

  it('shows six sections: about, activities, volunteering, blog, how to help, adoptions', () => {
    const main = loadNavigation();
    expect(main.map((link) => link.path)).toEqual(['/fundacja', '/dzialania', '/wolontariat', '/blog', '/jak-pomoc', '/adopcje']);
    expect(main.map((link) => link.label)).toEqual(['O fundacji', 'Działania fundacji', 'Wolontariat', 'Blog', 'Jak pomóc', 'Adopcje']);
  });

  it('keeps registry facts and contact under "O fundacji", petitions and interventions under "Działania fundacji"', () => {
    const [foundation, activities, volunteering] = loadNavigation();
    expect(foundation.children?.map((link) => link.label)).toEqual([
      'Historia Króliczej Nory', 'Cel', 'Statut', 'Dane i kontakt', 'Media społecznościowe',
    ]);
    expect(activities.children?.map((link) => link.path)).toEqual(['/dzialania/petycje', '/dzialania/interwencje']);
    expect(volunteering.children?.map((link) => link.label)).toEqual(['Jak zostać wolontariuszem']);
  });

  it('groups the bazaar, fundraisers and bank account under "Jak pomóc"', () => {
    const support = loadNavigation().find((link) => link.path === '/jak-pomoc');
    expect(support?.children?.map((link) => link.path)).toEqual(['/jak-pomoc/bazarek', '/jak-pomoc/zbiorki', '/jak-pomoc/konto']);
  });

  it('has no search item in the menu', () => {
    expect(loadNavigation().some((link) => link.path === '__search')).toBe(false);
  });
});
