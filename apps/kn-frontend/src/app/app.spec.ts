import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { App } from './app';

// The API is not available in unit tests: every request fails, so the app renders
// its fallback content, exactly as it would during an API outage.
async function renderWithApiUnavailable(): Promise<ComponentFixture<App>> {
  const fixture = TestBed.createComponent(App);
  const http = TestBed.inject(HttpTestingController);

  for (let round = 0; round < 10; round++) {
    fixture.detectChanges();
    const pending = http.match(() => true);
    if (!pending.length) break;
    pending.forEach((request) => request.flush(null, { status: 503, statusText: 'Service Unavailable' }));
  }

  await fixture.whenStable();
  return fixture;
}

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations(), provideRouter([])],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render the brand logo in the header', async () => {
    const fixture = await renderWithApiUnavailable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.brand-mark img')?.getAttribute('src')).toContain('assets/brand/kn.svg');
  });

  it('should keep utility actions outside the main and mobile navigation', async () => {
    const fixture = await renderWithApiUnavailable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.site-actions [aria-label="Konto"]')).toBeTruthy();
    expect(compiled.querySelector('.back-to-top')).toBeTruthy();
    expect(compiled.querySelector('.accessibility-tab')).toBeFalsy();
    expect(compiled.querySelector('.site-nav a[href="/konto"]')).toBeFalsy();
    expect(compiled.querySelector('.site-nav a[href="/dostepnosc"]')).toBeFalsy();
  });

  it('should not offer the English version while language switching is off', async () => {
    const fixture = await renderWithApiUnavailable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.language-menu-button')).toBeFalsy();
    expect(document.documentElement.lang).toBe('pl');
  });

  it('should not link to the disabled adoption map', async () => {
    const fixture = await renderWithApiUnavailable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('a[href="/adopcje/mapa"]')).toBeFalsy();
  });
});
