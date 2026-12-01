import { PetitionNoticeKind } from '../generated/prisma';
import { sha256Hex } from './petition-crypto';

/**
 * Current texts of the privacy notice and consents
 * (docs/petitions/ochrona-danych.md, sections 2–3). They are written to the
 * PetitionConsentNotice register at start-up and served to the form, so the
 * hash stored with each consent always matches the text the person saw.
 *
 * Never edit a text in place: change the version, so earlier consents keep
 * pointing to the wording they were given for.
 */
export const PRIVACY_NOTICE_VERSION = '1.0';

const PRIVACY_NOTICE = `Administratorem Twoich danych osobowych jest Fundacja Królicza Nora, ul. Strzelecka 29A/39, 61-846 Poznań, KRS 0001279381, NIP 7831967760, REGON 546191804, prowadząca serwis krolicza-nora.com.pl. W sprawach ochrony danych możesz napisać na adres fundacja@krolicza-nora.com.pl lub na adres siedziby Fundacji.

Przetwarzamy Twoje imię, nazwisko, adres e-mail, opcjonalnie miejscowość i kraj, a także informacje o popartej wersji petycji, pełnoletności, dacie i potwierdzeniu poparcia oraz udzielonych zgodach. Dane służą przyjęciu, potwierdzeniu i udokumentowaniu poparcia, zapobieganiu wielokrotnym zgłoszeniom z tego samego adresu oraz opracowaniu zbiorczych wyników. Podstawą jest Twoja zgoda (art. 6 ust. 1 lit. a RODO), a jeżeli poparcie ujawnia poglądy polityczne lub światopoglądowe — również wyraźna zgoda (art. 9 ust. 2 lit. a RODO). Jeśli wyrazisz odrębną zgodę, będziemy przesyłać aktualności dotyczące tej petycji na tej samej podstawie prawnej, lecz w odrębnym celu.

Dane techniczne (np. adres IP w logach bezpieczeństwa) niezbędne do ochrony serwisu przetwarzamy w naszym uzasadnionym interesie polegającym na zapewnieniu bezpieczeństwa (art. 6 ust. 1 lit. f RODO). Dane mogą otrzymać upoważnione osoby oraz dostawcy hostingu, poczty i usług IT działający na nasze zlecenie, a także organy uprawnione na podstawie prawa. Adresatom petycji przekazujemy wyniki zbiorcze, bez danych identyfikujących osoby popierające. Nie publikujemy list podpisujących.

Dane osobowe przetwarzamy na terenie Europejskiego Obszaru Gospodarczego (EOG). Nie przekazujemy ich do państw trzecich ani organizacji międzynarodowych.

Niepotwierdzone deklaracje usuwamy po 7 dniach. Potwierdzone przechowujemy do zakończenia kampanii i postępowania dotyczącego petycji, nie dłużej niż 12 miesięcy po późniejszym z tych zdarzeń, z corocznym przeglądem celowości. Po wycofaniu zgody zaprzestajemy przetwarzania opartego na niej i usuwamy dane, chyba że istnieje odrębna podstawa prawna. Usunięte dane mogą pozostawać w odizolowanych kopiach zapasowych do 30 dni. Zanonimizowane wyniki zbiorcze mogą być przechowywane bezterminowo. Dane aktualności przechowujemy do wycofania zgody albo zakończenia kampanii i postępowania. Standardowy okres przechowywania logów bezpieczeństwa wynosi 30 dni; dłużej tylko w razie udokumentowanego incydentu.

Masz prawo dostępu do danych, ich sprostowania, usunięcia, ograniczenia przetwarzania oraz — w zakresie przewidzianym przez RODO — przenoszenia danych. Możesz w każdej chwili wycofać zgodę bez wpływu na zgodność z prawem wcześniejszego przetwarzania. Wobec przetwarzania opartego na uzasadnionym interesie możesz wnieść sprzeciw. Masz także prawo do złożenia skargi do Prezesa Urzędu Ochrony Danych Osobowych (uodo.gov.pl).

Podanie danych i wyrażenie zgody są dobrowolne, ale brak danych wymaganych do obsługi deklaracji lub brak zgody uniemożliwi zarejestrowanie poparcia. Brak zgody na aktualności nie wpływa na możliwość poparcia petycji. Nie podejmujemy wobec Ciebie wyłącznie zautomatyzowanych decyzji wywołujących skutki prawne lub podobnie istotne skutki. Nie prowadzimy profilowania.

Poparcie możesz wycofać za pomocą funkcji wycofania na stronie petycji lub kontaktując się z Fundacją. Potwierdzenie adresu e-mail nie jest weryfikacją tożsamości. Fundacja jest formalnym podmiotem wnoszącym petycję we własnym imieniu w interesie publicznym. Twoja deklaracja dokumentuje poparcie społeczne.`;

const PROCESSING_CONSENT =
  'Wyrażam wyraźną zgodę na przetwarzanie moich danych osobowych przez Fundację Królicza Nora w celu przyjęcia, potwierdzenia i udokumentowania mojego poparcia dla tej petycji, w tym informacji o poparciu, jeżeli ujawnia ona moje poglądy polityczne lub światopoglądowe. Wiem, że zgodę mogę wycofać w każdej chwili.';

const UPDATES_CONSENT =
  'Chcę otrzymywać od Fundacji Królicza Nora na podany adres e-mail informacje o przebiegu tej petycji i wyrażam wyraźną zgodę na przetwarzanie danych w tym celu, w tym informacji o moim poparciu, jeśli ujawnia ono moje poglądy polityczne lub światopoglądowe. Zgodę mogę wycofać w każdej chwili.';

/** Template; {title} and {version} are filled in for the specific petition version. */
export const SUPPORT_DECLARATION =
  'Oświadczam, że popieram petycję „{title}”, wersja {version}, w przedstawionym brzmieniu.';
export const ADULT_DECLARATION = 'Oświadczam, że mam ukończone 18 lat.';

export interface PetitionNotice {
  kind: PetitionNoticeKind;
  version: string;
  text: string;
  textHash: string;
}

function notice(kind: PetitionNoticeKind, text: string): PetitionNotice {
  return {
    kind,
    version: PRIVACY_NOTICE_VERSION,
    text,
    textHash: sha256Hex(text),
  };
}

export const CURRENT_NOTICES: Record<PetitionNoticeKind, PetitionNotice> = {
  PRIVACY_NOTICE: notice(PetitionNoticeKind.PRIVACY_NOTICE, PRIVACY_NOTICE),
  PROCESSING_CONSENT: notice(
    PetitionNoticeKind.PROCESSING_CONSENT,
    PROCESSING_CONSENT,
  ),
  UPDATES_CONSENT: notice(PetitionNoticeKind.UPDATES_CONSENT, UPDATES_CONSENT),
};
