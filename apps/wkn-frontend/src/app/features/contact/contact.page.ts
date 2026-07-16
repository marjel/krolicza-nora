import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute } from '@angular/router';
import { ContentAsideComponent } from '@krolicza-nora/ui';

import { AuthStore } from '../../core/auth.store';
import { ContentApiService } from '../../core/content-api.service';

@Component({
  selector: 'app-contact-page',
  imports: [FormsModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, ContentAsideComponent],
  templateUrl: './contact.page.html',
  styleUrl: './contact.page.css',
})
export class ContactPage {
  private readonly contentApi = inject(ContentApiService);
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthStore);
  private readonly route = inject(ActivatedRoute);

  protected readonly email = signal('');
  protected readonly title = signal('');
  protected readonly topic = signal('produkty');
  protected readonly message = signal('');
  protected readonly status = signal('');
  protected readonly isSending = signal(false);
  protected readonly isLoggedIn = this.auth.isLoggedIn;
  protected readonly currentEmail = computed(() => this.auth.user()?.email ?? '');

  protected readonly content = toSignal(this.contentApi.getPage('kontakt'), {
    initialValue: { slug: 'kontakt', eyebrow: 'Kontakt', title: 'Kontakt', body: '', sections: [] },
  });

  constructor() {
    const product = this.route.snapshot.queryParamMap.get('product');
    if (this.route.snapshot.queryParamMap.get('subject') === 'availability' && product) {
      this.topic.set('produkty');
      this.title.set(`Powiadomienie o dostępności: ${product}`);
      this.message.set(`Proszę o informację, gdy produkt ${product} będzie ponownie dostępny.`);
    }
  }

  protected clear(): void {
    this.title.set('');
    this.message.set('');
    this.status.set('');
    if (!this.isLoggedIn()) this.email.set('');
  }

  protected submit(): void {
    this.status.set('Wysyłanie wiadomości...');
    this.isSending.set(true);
    this.http.post('/api/cms/contact', { email: this.isLoggedIn() ? this.currentEmail() : this.email(), title: this.title(), topic: this.topic(), message: this.message() }).subscribe({
      next: () => {
        this.status.set('Wiadomość została wysłana.');
        this.title.set('');
        this.message.set('');
        if (!this.isLoggedIn()) this.email.set('');
        this.isSending.set(false);
      },
      error: (error) => {
        this.status.set(this.errorMessage(error));
        this.isSending.set(false);
      },
    });
  }

  private errorMessage(error: unknown): string {
    const fallback = 'Nie udało się wysłać wiadomości. Sprawdź pola formularza i spróbuj ponownie.';
    if (!(error instanceof HttpErrorResponse)) return fallback;
    const message = (error.error as { message?: string | string[] } | undefined)?.message;
    return Array.isArray(message) ? message.join(' ') : message || fallback;
  }
}
