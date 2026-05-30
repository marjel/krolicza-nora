# Krolicza Nora

Monorepo dla sklepu internetowego Krolicza Nora.

## Struktura

- `frontend` - aplikacja Angular z globalnymi tokenami kolorow, motywami i strona startowa.
- `backend` - API NestJS z Prisma.
- `infra` - lokalna infrastruktura Docker Compose.
- `sources` - notatki i materialy zrodlowe.

## Domeny

- `kroliczanora.shop`
- `wkroliczejnorze.com`
- `wkroliczejnorze.com.pl`
- `wkroliczejnorze.pl`

## Brand assets

Logotypy sa w `frontend/public/assets/brand`:

- `krolicza-nora-white.svg`
- `w-kroliczej-norze-white.svg`

Pierwszy ekran uzywa na razie wariantu `krolicza-nora-white.svg`. Drugi zostaje w assets pod przyszly wybor po domenie.

## Start lokalny

```powershell
cd C:\ws\krolicza-nora\frontend
npm start
```

```powershell
cd C:\ws\krolicza-nora\backend
npm run start:dev
```
