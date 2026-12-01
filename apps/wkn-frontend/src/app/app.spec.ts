import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { App } from './app';
import { APP_VARIANT } from './core/app-variant';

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
      providers: [provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations(), provideRouter([]), { provide: APP_VARIANT, useValue: 'commerce' }],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render the shop logo in the header brand', async () => {
    const fixture = await renderWithApiUnavailable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.brand-mark img')?.getAttribute('src')).toContain('wkn-shopping.svg');
  });

  it('should keep utility actions outside the main and mobile navigation', async () => {
    const fixture = await renderWithApiUnavailable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.site-actions [aria-label="Konto"]')).toBeTruthy();
    expect(compiled.querySelector('.accessibility-tab')).toBeTruthy();
    expect(compiled.querySelector('.site-actions .cart-button')).toBeTruthy();
    expect(compiled.querySelector('.site-actions .cart-button mat-icon')?.textContent).toContain('shopping_bag');
    expect(compiled.querySelector('.site-nav a[href="/konto"]')).toBeFalsy();
    expect(compiled.querySelector('.site-nav a[href="/dostepnosc"]')).toBeFalsy();
    expect(compiled.querySelector('.language-menu-button')?.textContent).toContain('PL');
  });
});
