import { Injectable, computed, inject } from '@angular/core';

import { LanguageStore } from '../../core/language.store';

/**
 * Interface texts of the petitions module (docs/petitions/specyfikacja-modulu.md,
 * section 8). Legal texts (privacy notice, consents) come from the API so the
 * stored consent hash always matches what was shown; they exist only in Polish.
 */
const pl = {
  pageTitle: 'Petycje',
  listHeading: 'Petycje Fundacji',
  introFallback: [
    'Jednym z celów Fundacji Królicza Nora jest inicjowanie zmian w prawie dotyczących ochrony zwierząt. Petycja jest jednym z instrumentów umożliwiających wystąpienie do organów państwa z postulatem zmiany obowiązujących przepisów. Za pośrednictwem tej strony publikujemy petycje przygotowywane przez Fundację, ich uzasadnienia oraz informacje o przebiegu postępowań.',
    'Każdą petycję można przeczytać, pobrać w formacie PDF i poprzeć za pomocą formularza. Fundacja jest formalnym podmiotem wnoszącym petycje, a zebrane deklaracje dokumentują społeczne poparcie dla zawartych w nich postulatów.',
  ],
  readPetition: 'Przeczytaj petycję',
  emptyList: 'Nie ma jeszcze opublikowanych petycji.',
  loadError: 'Nie udało się wczytać petycji. Spróbuj ponownie później.',
  notFound: 'Nie znaleziono petycji.',
  published: 'Opublikowano',
  version: 'Wersja',
  confirmedCount: 'Potwierdzone deklaracje poparcia',
  recipients: 'Adresaci',
  signButton: 'Podpisz petycję',
  downloadPdf: 'Pobierz PDF',
  previousVersions: 'Wcześniejsze wersje',
  withdrawLink: 'Wycofaj poparcie',
  petitionTab: 'Petycja',
  documentsTitle: 'Dokumenty (PDF)',
  draftNote: 'Projekt jest roboczą propozycją legislacyjną Fundacji i może ulec zmianie. Poparcie dotyczy postulatu petycji, a nie niezmienności proponowanego brzmienia przepisów.',
  documentVersion: 'Wersja dokumentu',
  status: { ACTIVE: 'Zbieranie poparcia trwa', CLOSED: 'Zbieranie poparcia zakończone', ARCHIVED: 'Archiwum' } as Record<string, string>,
  closedInfo: 'Zbieranie deklaracji poparcia zostało zakończone.',
  backToPetition: 'Wróć do petycji',
  backToList: 'Wszystkie petycje',

  signTitle: 'Podpisz petycję',
  signIntro: 'Aby poprzeć petycję, wypełnij formularz i potwierdź deklarację za pomocą linku przesłanego na podany adres e-mail. Nie musisz zakładać konta.',
  firstName: 'Imię',
  lastName: 'Nazwisko',
  email: 'Adres e-mail',
  city: 'Miejscowość (opcjonalnie)',
  country: 'Kraj (opcjonalnie)',
  noCountry: 'Nie podaję',
  requiredFields: 'Pola wymagane',
  optionalField: 'Pole opcjonalne',
  privacyNoticeTitle: 'Klauzula informacyjna',
  showPrivacyNotice: 'Przeczytaj klauzulę informacyjną',
  submit: 'Wyślij deklarację',
  sending: 'Wysyłanie…',
  afterSubmitTitle: 'Sprawdź pocztę i potwierdź poparcie.',
  afterSubmitBody: 'Wysłaliśmy wiadomość z linkiem potwierdzającym. Link jest ważny przez 24 godziny. Niepotwierdzona deklaracja nie zostanie uwzględniona w liczniku. Z jednego adresu e-mail liczymy jeden podpis: jeśli ten adres już potwierdził poparcie, ponowna deklaracja nie zostanie doliczona, a zamiast linku wyślemy na niego taką informację (najwyżej raz na dobę).',
  resend: 'Wyślij link ponownie',
  resent: 'Jeśli deklaracja czeka na potwierdzenie, wysłaliśmy nowy link.',
  fieldRequired: 'To pole jest wymagane.',
  fieldInvalid: 'Sprawdź poprawność tego pola.',
  consentRequired: 'Zaznaczenie tego pola jest wymagane do złożenia deklaracji.',

  confirmTitle: 'Potwierdź poparcie',
  confirmBody: 'Aby zarejestrować poparcie petycji, wybierz „Potwierdzam”.',
  confirmButton: 'Potwierdzam',
  confirmed: 'Twoje poparcie zostało zarejestrowane.',
  missingToken: 'Link jest niepełny. Otwórz go ponownie z wiadomości e-mail.',

  withdrawTitle: 'Wycofaj poparcie',
  withdrawRequestBody: 'Podaj adres e-mail użyty przy składaniu deklaracji. Jeśli znajdziemy deklarację, wyślemy na ten adres link do wycofania poparcia.',
  withdrawRequestButton: 'Wyślij link do wycofania',
  withdrawRequested: 'Jeśli pod tym adresem jest deklaracja poparcia tej petycji, wysłaliśmy link do jej wycofania. Link jest ważny przez 24 godziny.',
  withdrawConfirmBody: 'Wycofanie usunie Twoją deklarację z licznika i wycofa zgody związane z tą petycją.',
  withdrawConfirmButton: 'Wycofuję poparcie',
  withdrawn: 'Twoje poparcie zostało wycofane.',

  errors: {
    PETITION_NOT_FOUND: 'Nie znaleziono petycji.',
    PETITION_VALIDATION: 'Sprawdź poprawność zaznaczonych pól.',
    PETITION_VERSION_OUTDATED: 'Treść petycji została zmieniona. Odśwież stronę i złóż deklarację dla aktualnej wersji.',
    PETITION_CLOSED: 'Zbieranie deklaracji poparcia zostało zakończone.',
    PETITION_RATE_LIMITED: 'Zbyt wiele prób w krótkim czasie. Spróbuj ponownie później.',
    PETITION_TOKEN_INVALID: 'Link jest nieważny, wygasł albo został już użyty.',
    PETITION_VERSION_INACTIVE: 'Ta wersja petycji nie jest już aktualna albo zbieranie poparcia zostało zakończone.',
    PETITION_UNAVAILABLE: 'Podpisywanie petycji jest chwilowo niedostępne. Spróbuj ponownie później.',
    default: 'Coś poszło nie tak. Spróbuj ponownie później.',
  } as Record<string, string>,
};

type PetitionTexts = typeof pl;

const en: PetitionTexts = {
  ...pl,
  pageTitle: 'Petitions',
  listHeading: 'Foundation petitions',
  introFallback: [
    'One of the goals of the Królicza Nora Foundation is to initiate changes in animal protection law. A petition allows us to ask public authorities to change the law. On this page we publish petitions prepared by the Foundation, their justifications and information about the proceedings.',
    'Each petition can be read, downloaded as a PDF and supported using the form. The Foundation formally submits the petitions; the declarations collected document public support for their demands.',
  ],
  readPetition: 'Read the petition',
  emptyList: 'No petitions have been published yet.',
  loadError: 'The petitions could not be loaded. Please try again later.',
  notFound: 'Petition not found.',
  published: 'Published',
  version: 'Version',
  confirmedCount: 'Confirmed declarations of support',
  recipients: 'Addressees',
  signButton: 'Sign the petition',
  downloadPdf: 'Download PDF',
  previousVersions: 'Earlier versions',
  withdrawLink: 'Withdraw support',
  petitionTab: 'Petition',
  documentsTitle: 'Documents (PDF)',
  draftNote: 'The draft is the Foundation\'s working legislative proposal and may change. Support concerns the petition\'s demand, not the exact wording of the proposed provisions.',
  documentVersion: 'Document version',
  status: { ACTIVE: 'Collecting support', CLOSED: 'Collection closed', ARCHIVED: 'Archive' },
  closedInfo: 'Collection of declarations of support has ended.',
  backToPetition: 'Back to the petition',
  backToList: 'All petitions',
  signTitle: 'Sign the petition',
  signIntro: 'To support the petition, fill in the form and confirm your declaration using the link sent to your e-mail address. No account is needed. The legal texts below are available in Polish only.',
  firstName: 'First name',
  lastName: 'Last name',
  email: 'E-mail address',
  city: 'City (optional)',
  country: 'Country (optional)',
  noCountry: 'Prefer not to say',
  requiredFields: 'Required',
  optionalField: 'Optional',
  privacyNoticeTitle: 'Privacy notice',
  showPrivacyNotice: 'Read the privacy notice',
  submit: 'Send declaration',
  sending: 'Sending…',
  afterSubmitTitle: 'Check your inbox and confirm your support.',
  afterSubmitBody: 'We have sent a confirmation link, valid for 24 hours. An unconfirmed declaration is not counted. We count one signature per e-mail address: if this address has already confirmed its support, the new declaration is not added and we send a notice instead of a link (at most once a day).',
  resend: 'Send the link again',
  resent: 'If a declaration is awaiting confirmation, we have sent a new link.',
  fieldRequired: 'This field is required.',
  fieldInvalid: 'Please check this field.',
  consentRequired: 'This box must be ticked to submit the declaration.',
  confirmTitle: 'Confirm your support',
  confirmBody: 'To register your support, choose “I confirm”.',
  confirmButton: 'I confirm',
  confirmed: 'Your support has been registered.',
  missingToken: 'The link is incomplete. Please open it again from the e-mail.',
  withdrawTitle: 'Withdraw support',
  withdrawRequestBody: 'Enter the e-mail address used for the declaration. If we find one, we will send a withdrawal link to that address.',
  withdrawRequestButton: 'Send withdrawal link',
  withdrawRequested: 'If this address has a declaration for this petition, we have sent a withdrawal link, valid for 24 hours.',
  withdrawConfirmBody: 'Withdrawing removes your declaration from the counter and withdraws the consents related to this petition.',
  withdrawConfirmButton: 'Withdraw my support',
  withdrawn: 'Your support has been withdrawn.',
  errors: {
    PETITION_NOT_FOUND: 'Petition not found.',
    PETITION_VALIDATION: 'Please check the highlighted fields.',
    PETITION_VERSION_OUTDATED: 'The petition has changed. Refresh the page and sign the current version.',
    PETITION_CLOSED: 'Collection of declarations of support has ended.',
    PETITION_RATE_LIMITED: 'Too many attempts. Please try again later.',
    PETITION_TOKEN_INVALID: 'The link is invalid, expired or has already been used.',
    PETITION_VERSION_INACTIVE: 'This version is no longer current or collection has ended.',
    PETITION_UNAVAILABLE: 'Signing is temporarily unavailable. Please try again later.',
    default: 'Something went wrong. Please try again later.',
  },
};

@Injectable({ providedIn: 'root' })
export class PetitionTextsService {
  private readonly language = inject(LanguageStore);
  readonly t = computed<PetitionTexts>(() => (this.language.activeLanguage() === 'en' ? en : pl));

  error(code: string | null): string {
    const errors = this.t().errors;
    return (code && errors[code]) || errors['default'];
  }
}

/** Extracts the one-time token from the URL fragment and removes it from the address bar. */
export function takeFragmentToken(): string | null {
  const match = /(?:^|[#&])token=([A-Za-z0-9_-]+)/.exec(window.location.hash);
  if (window.location.hash) {
    history.replaceState(history.state, '', window.location.pathname + window.location.search);
  }
  return match?.[1] ?? null;
}
