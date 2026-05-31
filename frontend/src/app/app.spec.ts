import { provideHttpClient } from '@angular/common/http';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideNoopAnimations(), provideRouter([])],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render the shop logo in the centered header brand', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.brand-mark img')?.getAttribute('src')).toContain('w-kroliczej-norze-gray.svg');
  });

  it('should keep utility actions outside the main and mobile navigation', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.site-actions a[href="/konto"]')).toBeTruthy();
    expect(compiled.querySelector('.site-actions a[href="/dostepnosc"]')).toBeTruthy();
    expect(compiled.querySelector('.cart-link[href="/koszyk"]')).toBeTruthy();
    expect(compiled.querySelector('.site-nav a[href="/konto"]')).toBeFalsy();
    expect(compiled.querySelector('.site-nav a[href="/dostepnosc"]')).toBeFalsy();
    expect(compiled.querySelectorAll('.language-switcher button').length).toBe(2);
  });
});
