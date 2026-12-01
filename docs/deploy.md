# Deploy produkcji

## Jak to działa

1. Merge do `main` (zwykle PR z `develop`) uruchamia workflow **CI**.
2. Dopiero gdy CI jest zielone, startuje workflow **Deploy to VPS**
   (`.github/workflows/deploy.yml`). Czerwone CI = brak deployu.
3. Deploy loguje się na serwer i w `/opt/krolicza-nora`:
   - pobiera dokładnie ten commit, który przeszedł CI,
   - **buduje nowe obrazy, podczas gdy stare kontenery dalej obsługują ruch**,
   - `docker compose up -d` podmienia tylko kontenery, których obraz lub konfiguracja się zmieniły.
     Bazy danych i Caddy zwykle nie są w ogóle restartowane,
   - sprawdza, czy strony i API odpowiadają (health checks),
   - wypisuje w logu poprzednią wersję (`Previous version (for rollback): …`).

Przerwa w działaniu: kilka sekund na podmianę zmienionego kontenera, zamiast całego czasu budowania.

Merge z `[skip ci]` w tytule commita nie uruchamia CI, a więc i deployu.

## Śledzenie deployu

```bash
gh run list --repo marjel/krolicza-nora --limit 5
gh run watch --repo marjel/krolicza-nora --exit-status
```

Czerwony deploy oznacza, że build albo health check się nie powiódł. Log z błędem:

```bash
gh run view --repo marjel/krolicza-nora --log-failed
```

Jeśli build się nie udał, stare kontenery dalej działają: strona nie przestała działać.

## Deploy ręczny

GitHub → Actions → **Deploy to VPS** → **Run workflow** (gałąź `main`). Wdraża aktualny `main`
bez czekania na CI, więc używamy go tylko wtedy, gdy CI dla tego commita jest zielone.

## Wycofanie zmian (rollback)

**Sposób zalecany: przez GitHuba.** Na stronie zmergowanego PR kliknij **Revert**, potem
zmerguj PR z cofnięciem. CI i deploy przejdą jak zwykle. Trwa to tyle, ile CI i deploy
(ok. 10–15 minut), ale kod w repo i na serwerze zostaje zgodny.

**Sposób awaryjny: bezpośrednio na serwerze**, gdy strona nie działa i nie można czekać.
Poprzednia wersja jest w logu deployu (`Previous version (for rollback): <sha>`):

```bash
cd /opt/krolicza-nora
sudo git reset --hard <sha>
sudo docker compose -f infra/docker-compose.prod.yml --env-file infra/.env.prod up -d --build
```

Potem i tak zrób **Revert** na GitHubie. Inaczej następny deploy wdroży wadliwą wersję ponownie.

**Uwaga na migracje bazy.** Cofnięcie kodu nie cofa zmian w strukturze bazy. Jeśli wdrożenie
zawierało migrację, przed rollbackiem zastanów się, czy stara wersja kodu zadziała z nową
strukturą bazy. W razie wątpliwości najpierw zrób backup.

## Znane problemy

- `commerce-api` na produkcji restartuje się w pętli (hasło do bazy w `.env.prod` nie zgadza się
  z hasłem w bazie). Health check sklepu jest na razie tylko ostrzeżeniem, nie blokuje deployu.
- Cache budowania Dockera zajmuje większość dysku serwera. Czyszczenie trzeba uzgodnić z adminem.
