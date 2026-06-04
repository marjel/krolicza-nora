import { Injectable, signal } from '@angular/core';

const CMS_REFRESH_KEY = 'krolicza-nora-cms-refresh';

@Injectable({ providedIn: 'root' })
export class CmsRefreshService {
  readonly revision = signal(0);

  constructor() {
    window.addEventListener('storage', (event) => {
      if (event.key === CMS_REFRESH_KEY) {
        this.revision.update((revision) => revision + 1);
      }
    });
  }

  notifyContentChanged(): void {
    this.revision.update((revision) => revision + 1);
    localStorage.setItem(CMS_REFRESH_KEY, String(Date.now()));
  }
}
