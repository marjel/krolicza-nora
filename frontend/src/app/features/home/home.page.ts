import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink],
  template: `
    <section class="hero-page home-hero" aria-labelledby="home-title">
      <div class="hero-copy">
        <p class="eyebrow">Kr&oacute;licza Nora</p>
        <h1 id="home-title">Strona g&#x142;&oacute;wna serwisu i wej&#x15B;cie do sklepu.</h1>
        <p>Tu opowiemy o misji, tymczasach, adopcjach i codziennej pracy. Sklep W Kr&oacute;liczej Norze b&#x119;dzie najwa&#x17C;niejszym miejscem zakupowym, ale ca&#x142;y serwis ma prowadzi&#x107; do &#x15B;wiadomej opieki nad zwierz&#x119;tami.</p>
        <div class="hero-actions"><a class="primary-action" routerLink="/sklep">Przejd&#x17A; do sklepu</a><a class="secondary-action" routerLink="/fundacja">Poznaj fundacj&#x119;</a></div>
      </div>
      <aside class="hero-callout" aria-label="Skr&oacute;t misji"><h2>Misja</h2><p>Nie promujemy klatek ani kojc&oacute;w. Sklep i tre&#x15B;ci b&#x119;d&#x105; wspiera&#x142;y dobrostan, ruch, diet&#x119; i m&#x105;dr&#x105; opiek&#x119;.</p></aside>
    </section>
    <section class="content-band" aria-labelledby="home-sections-title"><div class="section-heading"><p class="eyebrow">Serwis</p><h2 id="home-sections-title">G&#x142;&oacute;wne modu&#x142;y strony</h2></div><div class="feature-grid four-columns"><article><h3>Misja</h3><p>Warto&#x15B;ci, zasady sprzeda&#x17C;y i tre&#x15B;ci edukacyjne zgodne z dobrostanem zwierz&#x105;t.</p></article><article><h3>Zwierzaki na tymczasie</h3><p>Miejsce na profile zwierz&#x105;t, opisy potrzeb i aktualny status.</p></article><article><h3>Media spo&#x142;eczno&#x15B;ciowe</h3><p>Agregacja aktywno&#x15B;ci i kana&#x142;&oacute;w, kt&oacute;re p&oacute;&#x17A;niej podepniemy przez CMS.</p></article><article><h3>Wideo</h3><p>Wybrane filmy z YouTube, zarz&#x105;dzane z panelu administratora.</p></article></div></section>
  `,
})
export class HomePage {}
