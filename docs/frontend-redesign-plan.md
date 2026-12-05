# Plan: przebudowa frontendu kn-frontend

## Cel

- Nowocześniejszy, bardziej interaktywny wygląd, bez klimatu „WordPress 2016”.
- Strona zaprojektowana najpierw pod smartfon w przeglądarce.
- Artykuły czytelne na monitorze: wąska kolumna tekstu zamiast tekstu na całą
  szerokość ekranu.
- Bez zmian: obecna paleta kolorów, logo, motywy dostępności oraz kontekstowa
  edycja CMS dla adminów.

## Stan obecny (co blokuje „nowoczesny” wygląd)

| Obszar | Teraz | Skutek |
|---|---|---|
| Szerokość treści | `--app-content-max-width: 120rem`, artykuł `max-width: none` | Na monitorze linia tekstu ma 200+ znaków |
| Kształty | `* { border-radius: 0 !important }`, `--shadow-soft: none` | Wszystko jest kanciaste i płaskie |
| Linie | Przerywane i kropkowane obramowania (`--line-major`, `--line-card`) | Główne źródło „starego” wyglądu |
| Typografia | Jeden krój (Bahnschrift) do wszystkiego | Brak hierarchii, słabe do długiego czytania |
| Style | 2970 linii w `styles.css` + Angular Material `azure-blue` z nadpisaniami | Trudno zmieniać wygląd spójnie |
| Breakpointy | Głównie 720px i 1180px, układ desktop-first | Na telefonie dużo „ściskania” desktopu |

Już mamy i warto wykorzystać: `withViewTransitions()` w routerze, GSAP
(używany na stronie głównej), Tailwind 4, tokeny kolorów w CSS variables
i trzy motywy (`default`, `sunrise`, `high-contrast`).

## Czego nie ruszamy: CMS

Edycja kontekstowa nie zależy od wyglądu stron, tylko od **ścieżki URL**:

- `ContextCmsEditorService` (`openAdd` / `openEdit` / `delete`) dostaje ścieżkę,
  a `resolveCmsEntity()` sam znajduje stronę, ogłoszenie albo organizację.
- Wywołują go `navigation-tree` i `breadcrumbs` oraz edytory sekcji
  (`cms-aside-editor`, `cms-slideshow-editor`).
- Model treści (`main`, `rightBlock`, `sections`, `slideshow`, `imageAlign`,
  `buttonsAlign`, `imageSizeMode`) zostaje bez zmian. Przebudowa to tylko
  warstwa prezentacji. Jedyny wyjątek w `content-api` opisuje sekcja niżej.

Zasady, żeby tego nie zepsuć:

1. Nowe menu i okruszki muszą zachować wejścia do edycji. Lepiej: dodać
   osobny, pływający **pasek admina** („Edytuj tę stronę”, „Dodaj podstronę”)
   widoczny tylko dla adminów, żeby edycja nie zależała od tego, jak wygląda
   menu na telefonie.
2. Każde pole, które admin ustawia w CMS (np. wyrównanie obrazka, przyciski,
   prawy blok), musi mieć widoczny efekt w nowym układzie. Jeśli coś przestaje
   mieć sens (np. `imageAlign: left` w wąskiej kolumnie), ustalamy nowe
   znaczenie, zamiast cicho je ignorować.
3. Podgląd w edytorze CMS używa tych samych komponentów co strona publiczna.
4. Testy `cms-context.models.spec.ts` muszą przechodzić po każdym etapie.
5. Żadnych nowych treści ani linków wpisanych na sztywno w komponentach.

### Do przeniesienia do CMS w ramach przebudowy

Decyzja z 5.12.2026: wszystko, co widać na stronie, ma być edytowalne
z CMS. Dziś na sztywno w kodzie są:

- **Profile w mediach społecznościowych** (`core/social-links.ts`,
  używane przez szablon `social`): Facebook, Instagram, YouTube.
- **Kontakt „Pilna pomoc” w stopce** (`site-footer`): telefon i e-mail
  interwencyjny oraz teksty z `shell-text.service.ts`.
- **Adresy zapasowe** w `core/default-pages.ts` (bazarek, zbiórka ogólna).
  Zostają tylko jako treść pustej strony, ale ich wartości powinny trafić
  do CMS.

Zrobione (zamiast osobnego wpisu „Ustawienia strony” używamy istniejących
stron CMS, więc nie trzeba nowego panelu):

- profile społecznościowe to **sekcje strony „Media społecznościowe”**:
  ikona sekcji = sieć (`facebook`, `instagram`, `youtube`, `tiktok`; bez
  ikony sieć jest rozpoznawana po linku), tytuł = nazwa, treść = opis,
  etykieta buttonu = nazwa profilu, link buttonu = adres profilu;
- telefon i e-mail interwencyjny to **buttony głównego bloku nowej strony
  „Pilna pomoc”** (`tel:` / `mailto:`), do której prowadzi przycisk w nagłówku;
- stopka czyta oba miejsca przez `SiteContactsStore` i po zalogowaniu
  admina pokazuje przyciski „Profile społecznościowe” i „Kontakt pilny”,
  które otwierają edytor tych stron;
- obecne wartości wpisuje migracja `20261206090000_cms_social_profiles_urgent_contacts`
  (pomija wiersze, które już istnieją). Migracja musi wejść razem z nowym
  frontendem, bo frontend nie ma już tych wartości w kodzie.

Teksty z `shell-text.service.ts` (np. „Królik w potrzebie?”) zostają
tekstami interfejsu.

Zbiórki i bazarek są już edytowalne (sekcje z `linkUrl`/`linkLabel`
i przyciski w szablonie `fundraisers`), nie wymagają zmian.

### Menu Bloga

Podmenu Bloga ma tylko jedną pozycję: „Wszystkie artykuły”. Lista artykułów
jest na stronie bloga, bo przy kilkudziesięciu tekstach menu byłoby za
długie. Dziś `ContentApiService.normalizeContentNavigation` dokleja do menu
każdy opublikowany artykuł (`mergeBlogArticleLinks`), więc trzeba to zmienić
w etapie 2 (szkielet).

## Kierunek wizualny

**Kolory:** zostają obecne tokeny (`--color-primary #1f7a3f`,
`--color-accent #ef7f22`, `--color-forest #123d2a`, `--color-surface #fbfaf5`
itd.). Zmieniamy proporcje: dużo jasnego tła, zieleń do nawigacji i przycisków,
pomarańcz tylko do akcentów (CTA, aktywne stany), ciemna zieleń `forest` do
sekcji „wyróżnionych” i stopki.

**Logo:** odręczne, szare litery z uszami i kropką. To podpowiada charakter
strony: ciepły, ręcznie robiony, a nie korporacyjny. Proponujemy:

- zaokrąglone rogi (np. 12–20px dla kart i zdjęć, pigułki dla przycisków),
- miękkie cienie zamiast przerywanych linii,
- pojedyncze odręczne akcenty (podkreślenie, kropka z logo jako znacznik
  aktywnej pozycji w menu), ale nie na każdym elemencie.

**Typografia:**

- Treść artykułów: krój zaprojektowany do czytania, ok. 18–20px na telefonie
  i desktopie, interlinia 1.6–1.7.
- Nagłówki: wyraźnie większe niż tekst, skala płynna (`clamp()`).
- **Do sprawdzenia: licencja Bahnschrift.** To font Microsoftu, a my
  serwujemy go z własnego serwera (`public/assets/fonts/bahnschrift.woff2`).
  Licencja Windows zwykle na to nie pozwala. Przy przebudowie warto przejść
  na darmowy krój (Google Fonts / OFL), hostowany lokalnie.

**Czego unikać** (wspólne wnioski z Impeccable i Hallmark): eyebrow nad każdym
nagłówkiem (teraz mamy `.eyebrow` prawie wszędzie), napisy wersalikami z dużym
odstępem liter, karty w kartach, wszystko w tej samej wadze wizualnej,
stockowe zdjęcia. Zdjęcia mają być nasze: prawdziwe króliki z fundacji.

## Artykuły: układ do czytania

- Kolumna tekstu `max-width: 65–70ch` (ok. 680–720px), wyśrodkowana.
- Zdjęcia, galerie i cytaty mogą „wychodzić” poza kolumnę (szerokość
  ok. 1000–1100px) dzięki siatce z nazwanymi liniami
  (`grid-template-columns: [full-start] … [content-start] … [content-end] … [full-end]`).
  CKEditor generuje HTML, więc reguły dotyczą `.rich-content > *`.
- `rightBlock`: na szerokim ekranie przyklejony z boku (`position: sticky`),
  poniżej ~1100px przenosi się pod tekst.
- `sections`: pod artykułem jako lista kart, nie wąska siatka.
- Na telefonie: marginesy min. 20px, brak poziomego przewijania, obrazki na
  całą szerokość.
- Dodatki: pasek postępu czytania, szacowany czas czytania, spis treści
  z nagłówków `h2` dla długich tekstów, „Czytaj dalej” na końcu.
- Ocena i komentarze bez zmian w logice, nowy wygląd.

## Telefon najpierw

- Style piszemy od 360px w górę (`min-width` media queries), a nie od desktopu
  w dół.
- Nagłówek: kompaktowy, chowa się przy przewijaniu w dół i wraca przy
  przewijaniu w górę.
- Menu: panel wysuwany od dołu (bottom sheet) z dużymi polami dotyku.
  Rozważyć dolny pasek z 3–4 najważniejszymi sekcjami (Adopcje, Blog,
  Fundacja, Kontakt).
- Cele dotyku min. 44×44px, formularze z właściwym `inputmode`/`autocomplete`.
- Listy ogłoszeń adopcyjnych: jedna kolumna z dużymi zdjęciami, filtry
  w panelu, ulubione jednym tapnięciem.
- Obrazki: `NgOptimizedImage`, `srcset`, leniwe ładowanie, stałe proporcje
  (bez przeskakiwania układu).

## Interaktywność

- Płynne przejścia między stronami: View Transitions już są włączone,
  dodajemy nazwane przejścia (np. zdjęcie królika z listy płynnie przechodzi
  w nagłówek ogłoszenia).
- Delikatne pojawianie się sekcji przy przewijaniu (CSS scroll-driven
  animations lub GSAP, który już mamy).
- Reakcje na dotyk i hover: lekkie uniesienie kart, wciśnięcie przycisków.
- Wszystko wyłączone przy `prefers-reduced-motion` i w motywie
  `high-contrast`.
- Animacje muszą działać z SSR (patrz `docs/ssr-open-graph-plan.md`): treść
  widoczna bez JS, animacje tylko jako dodatek po hydracji.

## Narzędzia (podesłane źródła)

| Źródło | Co to jest | Jak użyjemy |
|---|---|---|
| [Impeccable](https://impeccable.style/) | Skill dla Claude Code: tworzy `PRODUCT.md` i `DESIGN.md`, komendy `typeset`, `layout`, `adapt`, `audit`, detektor „AI slop” | **Główne narzędzie.** `DESIGN.md` jako jedno źródło prawdy o kolorach, typografii i kształtach; `audit` po każdym etapie |
| [Hallmark](https://github.com/nutlope/hallmark) | Skill anty-slop z linterem i `redesign` (zachowuje treść i logikę) | Druga opinia: `/hallmark audit` na gotowych stronach. Jego zdjęcia z Wikimedia nam się nie przydadzą, mamy własne |
| [Taste Skill](https://www.tasteskill.dev/) | Skill sprawdzający stronę w przeglądarce na 1440/768/390px | Automatyczne sprawdzanie układu na telefonie (tekst przy krawędzi, ucięty tekst, puste miejsca) |
| [awesome-claude-design](https://github.com/VoltAgent/awesome-claude-design) | Zbiór plików `DESIGN.md` marek, do claude.ai/design | Inspiracja, nie wzór do kopiowania. Najbliżej nam: Notion (ciepły minimalizm), Sanity i Mintlify (czytelność), Clay (organiczne kształty) |

Rekomendacja: instalujemy skille **w projekcie**, nie globalnie, i nie
wszystkie naraz, bo ich reguły mogą się wykluczać. Start: Impeccable,
Hallmark tylko do audytu.

## Etapy

Każdy etap to osobny PR, wdrażany najpierw na staging.

0. **Fundamenty.** `DESIGN.md` + `PRODUCT.md` (Impeccable), nowe tokeny
   (promienie, cienie, odstępy, skala typografii) w `packages/theme`,
   decyzja o foncie. Usunięcie globalnego `border-radius: 0 !important`.
   Material: motyw z naszych tokenów zamiast `azure-blue` + nadpisań.
1. **Artykuł i strony treści.** Kolumna do czytania, nowy `rich-content`,
   prawy blok, sekcje. Największy zysk przy najmniejszym ryzyku.
2. **Szkielet.** Nagłówek, menu mobilne, okruszki, stopka, pasek admina.
3. **Strona główna i listy.** Slideshow, blog, ogłoszenia adopcyjne, mapa.
4. **Interakcje.** Przejścia, animacje przewijania, mikrointerakcje.
5. **Audyt.** Impeccable `audit`, Hallmark `audit`, Taste checks na 390px,
   Lighthouse (mobile), sprawdzenie wszystkich trzech motywów i edycji CMS
   na każdym typie strony.

Przy okazji etapów 0–3 dzielimy `styles.css` na style komponentów, żeby
nowy wygląd nie powstawał jako kolejna warstwa nadpisań.

## Otwarte pytania

1. Czy jest kolorowa wersja logo, czy zostaje szare na każdym tle?
2. Font: zostajemy przy Bahnschrift (wymaga sprawdzenia licencji), czy
   wybieramy nowy krój?
3. Czy motyw `sunrise` zostaje jako opcja dla użytkowników?
4. Czy dolny pasek nawigacji na telefonie jest akceptowalny?
5. Czy zaczynamy od SSR (`ssr-open-graph-plan.md`), czy od przebudowy?
   Kolejność ma znaczenie: SSR zmienia sposób ładowania danych w komponentach,
   które i tak będziemy przepisywać.
