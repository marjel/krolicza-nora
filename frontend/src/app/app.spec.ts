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

  it('should render the main navigation with the shop link featured', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.site-nav a.is-featured')?.textContent).toContain('W Króliczej Norze');
  });

  it('should expose cart, account, accessibility and language controls outside the main nav', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.cart-link')?.textContent).toContain('Koszyk');
    expect(compiled.querySelector('.site-actions a[href="/konto"]')?.textContent).toContain('Konto');
    expect(compiled.querySelector('.site-actions a[href="/dostepnosc"]')?.textContent).toContain('Dostępność');
    expect(compiled.querySelectorAll('.language-switcher button').length).toBe(2);
  });
});
