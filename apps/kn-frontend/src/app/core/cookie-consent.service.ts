import { Injectable, computed, signal } from '@angular/core';

const CONSENT_STORAGE_KEY = 'krolicza-nora-cookie-consent';
const CONSENT_VERSION = 1;

interface StoredCookieConsent {
  acceptedAt: string;
  necessary: true;
  version: number;
}

@Injectable({ providedIn: 'root' })
export class CookieConsentService {
  private readonly consent = signal<StoredCookieConsent | null>(this.readConsent());
  private readonly settingsRequested = signal(false);

  readonly visible = computed(() => !this.consent() || this.settingsRequested());

  acceptNecessary(): void {
    const consent: StoredCookieConsent = {
      acceptedAt: new Date().toISOString(),
      necessary: true,
      version: CONSENT_VERSION,
    };

    this.consent.set(consent);
    this.settingsRequested.set(false);

    try {
      this.storage?.setItem(CONSENT_STORAGE_KEY, JSON.stringify(consent));
    } catch {
      // The banner stays dismissed for this page view when storage is unavailable.
    }
  }

  openSettings(): void {
    this.settingsRequested.set(true);
  }

  closeSettings(): void {
    if (this.consent()) {
      this.settingsRequested.set(false);
    }
  }

  private readConsent(): StoredCookieConsent | null {
    try {
      const raw = this.storage?.getItem(CONSENT_STORAGE_KEY);
      if (!raw) return null;
      const consent = JSON.parse(raw) as Partial<StoredCookieConsent>;
      return consent.version === CONSENT_VERSION && consent.necessary === true
        ? consent as StoredCookieConsent
        : null;
    } catch {
      this.storage?.removeItem(CONSENT_STORAGE_KEY);
      return null;
    }
  }

  private get storage(): Storage | null {
    return typeof localStorage === 'undefined' ? null : localStorage;
  }
}
