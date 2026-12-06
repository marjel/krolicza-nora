const MESSAGES: Record<string, string> = {
  PETITION_NOT_FOUND: 'Nie znaleziono petycji albo moduł petycji jest wyłączony.',
  PETITION_VALIDATION: 'Uzupełnij wymagane pola.',
  PETITION_SLUG_TAKEN: 'Ten adres (slug) jest już zajęty.',
  PETITION_DRAFT_EXISTS: 'Istnieje już nieopublikowany szkic wersji.',
  PETITION_VERSION_PUBLISHED: 'Opublikowanej wersji nie można zmieniać. Utwórz nową wersję.',
  PETITION_PDF_INVALID: 'Plik musi być dokumentem PDF o rozmiarze do 20 MB.',
  PETITION_CLOSED: 'Petycja jest zamknięta.',
  PETITION_NOT_ACTIVE: 'Petycja nie jest aktywna.',
  PETITION_NOT_CLOSED: 'Archiwizować można tylko zamkniętą petycję.',
};

const FIELDS: Record<string, string> = {
  title: 'tytuł',
  summary: 'krótki opis',
  content: 'treść',
  recipients: 'adresaci',
  pdf: 'plik PDF',
  slug: 'adres (dozwolone małe litery, cyfry i myślniki; nazwy podpisz, potwierdz, wycofaj, pdf są zarezerwowane)',
  kind: 'rodzaj dokumentu',
  buttons: 'przyciski (napis do 60 znaków, adres zaczynający się od / albo https://, najwyżej 5 dodatkowych)',
  label: 'nazwa zakładki (do 80 znaków)',
};

export function adminPetitionError(code: string | null, fields: string[] = []): string {
  const base = (code && MESSAGES[code]) || 'Operacja nie powiodła się. Sprawdź uprawnienia i spróbuj ponownie.';
  const names = fields.map((field) => FIELDS[field] ?? field);
  return names.length ? `${base} Sprawdź: ${names.join(', ')}.` : base;
}
