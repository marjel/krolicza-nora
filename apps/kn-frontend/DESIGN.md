# DESIGN.md: Królicza Nora (kn-frontend)

Jedno źródło prawdy o wyglądzie serwisu. Wartości żyją w kodzie:

- kolory i motywy: `apps/kn-frontend/src/styles.css` (`:root`,
  `:root[data-theme="sunrise"]`, `:root[data-theme="high-contrast"]`),
- kształt, odstępy, typografia, ruch: `packages/theme/src/tokens.css`.

Nie wpisujemy wartości na sztywno w komponentach. Zawsze `var(--token)`.

## Charakter

Ciepło, spokój, ręczna robota. Logo to odręczne, szare litery z uszami
królika i ciemną kropką. Strona ma być miękka i przyjazna, ale nie
dziecinna. Dużo jasnego tła, zdjęcia prawdziwych królików grają pierwsze
skrzypce.

## Kolory

| Token | Domyślny | Rola |
|---|---|---|
| `--color-primary` | `#1f7a3f` | Linki, przyciski główne, aktywne stany |
| `--color-accent` | `#ef7f22` | Tylko akcenty: CTA, ulubione, wyróżnienia. Nie jako tło dużych powierzchni |
| `--color-forest` | `#123d2a` | Ciemne sekcje, stopka, kolor cieni |
| `--color-surface` | `#fbfaf5` | Tło strony |
| `--color-surface-muted` | `#eef3e7` | Tło sekcji pomocniczych |
| `--color-card` | `#ffffff` | Karty, pola, okna |
| `--color-text` | `#1c211c` | Tekst |
| `--color-text-muted` | `#919b8b` | Tekst pomocniczy. **Uwaga:** kontrast ok. 2,9:1 na białym, poniżej WCAG AA. Nie używać do treści do czytania |
| `--color-border` | `#d6dfcd` | Obramowania |

Angular Material dostaje kolory przez tokeny `--mat-sys-*` zmapowane na
powyższe (w `styles.css`). Nowy komponent Material nie potrzebuje
własnych nadpisań kolorów.

Motywy `sunrise` i `high-contrast` nadpisują tylko `--color-*`.
`high-contrast` wyłącza cienie.

## Kształt

| Token | Wartość | Użycie |
|---|---|---|
| `--radius-xs` | 6px | Drobne elementy, checkboxy |
| `--radius-sm` | 10px | Pola formularzy, małe przyciski, komunikaty |
| `--radius-md` | 16px | Karty, panele, zdjęcia |
| `--radius-lg` | 24px | Okna dialogowe, duże sekcje |
| `--radius-xl` | 32px | Bannery, hero |
| `--radius-pill` | 999px | Tagi, przyciski Material |

Element ze zdjęciem w środku dostaje `overflow: hidden`, żeby zdjęcie nie
wystawało poza zaokrąglenie.

## Linie i cienie

- Linie są ciągłe, cienkie i jasne: `--line-card`, `--line-major`,
  `--line-subtle`. Bez linii przerywanych i kropkowanych.
- Cienie mają odcień `--color-forest`, nie czarny:
  `--shadow-sm` (karty w spoczynku), `--shadow-md` (hover, menu),
  `--shadow-lg` (okna, panele wysuwane).
- Karta ma albo obramowanie, albo cień. Nie oba naraz i nie karta w karcie.

## Typografia

- Krój: `--font-ui` (obecnie Bahnschrift, licencja do sprawdzenia, decyzja
  o zmianie otwarta).
- Skala płynna: `--text-xs` … `--text-3xl`. Tekst artykułu: `--text-reading`
  (17–19px), interlinia `--leading-body` (1.65).
- Nagłówki: `--leading-tight` (1.15). Bez wersalików z rozstrzelonymi
  literami w nagłówkach.
- Szerokość tekstu do czytania: `--measure` (68ch). Nigdy tekst na całą
  szerokość ekranu.

## Układ

- Odstępy tylko ze skali `--space-1` … `--space-9` (baza 4px).
- Margines boczny: `--space-gutter`. Odstęp między sekcjami: `--space-section`.
- Szerokości: `--width-content` (tekst), `--width-wide` (tekst ze zdjęciami),
  `--width-full` (listy, siatki).
- Style piszemy od telefonu (360px) w górę, `min-width` media queries.
- Cel dotyku min. `--tap-target` (44px).

## Ruch

- Czas: `--duration-fast` (hover, wciśnięcie), `--duration-base` (panele),
  `--duration-slow` (wejścia sekcji, przejścia stron).
- Krzywa: `--ease-out` dla wejść, `--ease-in-out` dla przesunięć.
- `prefers-reduced-motion` zeruje czasy w tokenach. Animacje oparte na
  tokenach wyłączają się same.
- Animujemy tylko `transform` i `opacity`.

## Czego unikamy

- Eyebrow (mały napis nad nagłówkiem) nad każdym nagłówkiem.
- Wersaliki z dużym odstępem liter jako ozdoba.
- Karty w kartach, wszystko w tej samej wadze wizualnej.
- Jedno kolorowe słowo w nagłówku jako ozdoba.
- Stockowe zdjęcia i ilustracje AI. Tylko nasze zdjęcia.
- Przerywane linie i ostre, kanciaste rogi (stary wygląd).
