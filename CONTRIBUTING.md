# Jak pracujemy

## Gałęzie i środowiska

| Gałąź | Środowisko | Jak trafia tam kod |
|---|---|---|
| `feature/…`, `fix/…` | lokalnie, u autora | praca bieżąca |
| `develop` | staging (`docs/staging.md`) | merge PR po zielonym CI i review |
| `main` | produkcja | merge PR z `develop` po sprawdzeniu na stagingu |

Przepływ zmiany:

1. Nowa gałąź od `develop`: `feature/krotki-opis` albo `fix/krotki-opis`.
2. Pull request do `develop`. CI musi być zielone, druga osoba robi review.
3. Po merge'u deploy na staging i sprawdzenie.
4. Wydanie: PR z `develop` do `main`. **Merge do `main` wdraża produkcję**: po zielonym CI
   startuje workflow „Deploy to VPS” (szczegóły i rollback: `docs/deploy.md`). Merge robimy,
   gdy ktoś może popatrzeć na deploy.

Pilne poprawki produkcji: gałąź `fix/…` od `main`, PR do `main`, a po wdrożeniu merge
`main` do `develop`, żeby poprawka nie zginęła.

## CI

Workflow `.github/workflows/ci.yml` uruchamia się przy każdym PR do `main` i `develop`:

- build wszystkich aplikacji i testy jednostkowe,
- migracje Prisma na pustej bazie MySQL (te same, które kontenery uruchamiają przy starcie),
- walidacja plików Compose i Caddy,
- build obrazów Dockera (bez publikowania).

PR z czerwonym CI nie jest mergowany.

### Zmiany, które nie wymagają deployu

Jeśli PR do `main` zmienia tylko dokumentację, testy albo konfigurację CI, wpisz `[skip ci]`
w tytule commita merge'a. GitHub pominie wtedy CI dla tego pusha, a deploy produkcji
uruchamia się tylko po zielonym CI, więc też się nie wykona.

## Konwencje

- Commity, tytuły i opisy PR piszemy po angielsku, np. `fix: hide adoption map link`.
- Sekretów (`.env`, hasła, klucze) nigdy nie commitujemy. Przykłady trzymamy w `*.example`.
- Dane w treści stron (CMS) są w bazie, nie w repo. Zmiany treści robione na stagingu
  trzeba powtórzyć na produkcji.

## Uruchomienie lokalne

Patrz `README.md`. Na Linuksie/WSL zamiast `npm.cmd` używaj `npm`.
