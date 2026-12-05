# PRODUCT.md: Królicza Nora (kn-frontend)

## Czym jest serwis

Strona fundacji Królicza Nora (krolicza-nora.com.pl), założonej w listopadzie
2026. Fundacja pomaga królikom: adopcje, edukacja opiekunów, petycje
i budowanie społeczności wokół odpowiedzialnej opieki.

Sklep „W Króliczej Norze” to osobny serwis (`apps/wkn-frontend`) i nie jest
objęty tym dokumentem.

## Kto korzysta

1. **Osoby szukające królika do adopcji.** Najczęściej z telefonu, często
   z linku na Facebooku lub Instagramie. Chcą szybko zobaczyć zdjęcia,
   charakter zwierzaka i jak złożyć wniosek.
2. **Czytelnicy bloga.** Wchodzą z social mediów na jeden artykuł. Czytają
   długie teksty na telefonie, czasem na komputerze.
3. **Osoby wspierające fundację.** Szukają informacji o fundacji, danych do
   wpłat, petycji, kontaktu.
4. **Admini fundacji.** Kilka osób bez wiedzy technicznej. Edytują treści
   bezpośrednio na stronie (edycja kontekstowa CMS), dodają ogłoszenia
   adopcyjne i artykuły.

## Najważniejsze zadania

- Przeczytać artykuł do końca bez zmęczenia.
- Przejrzeć króliki do adopcji i zapisać ulubione.
- Znaleźć organizację adopcyjną na mapie.
- Podpisać petycję.
- (Admin) Zmienić treść strony tam, gdzie się ją widzi.

## Ton

Ciepły, bezpośredni, bez infantylizmu. Króliki to zwierzęta, nie zabawki ani
maskotki. Fundacja nie wypowiada się jako ekspert medyczny. Zdjęcia: tylko
prawdziwe króliki i ludzie fundacji, bez stocków.

## Dostępność (wymagania)

- WCAG 2.2 AA dla wszystkich motywów, AAA dla motywu `high-contrast`.
- Panel dostępności z motywami: `default`, `sunrise`, `high-contrast`.
- Pełna obsługa klawiaturą, widoczny focus (`--color-focus`).
- `prefers-reduced-motion` wyłącza animacje.
- Cele dotyku min. 44×44px.
- Treść czytelna bez JavaScriptu (planowany SSR).

## Ograniczenia techniczne

- Angular 21 + Angular Material + Tailwind 4.
- Wygląd zmienia tylko warstwę prezentacji. Model treści CMS (`main`,
  `rightBlock`, `sections`, `slideshow` i ich ustawienia) zostaje bez zmian.
- Edycja kontekstowa działa po ścieżce URL (`ContextCmsEditorService`) i musi
  być dostępna na każdym typie strony.
