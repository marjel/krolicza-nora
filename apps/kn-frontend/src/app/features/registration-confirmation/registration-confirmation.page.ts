import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { PreloaderComponent } from '../../shared/preloader/preloader.component';

type ConfirmationResponse = {
  status: 'confirmed' | 'already-confirmed';
  name: string;
};

@Component({
  selector: 'app-registration-confirmation-page',
  imports: [PreloaderComponent],
  templateUrl: './registration-confirmation.page.html',
  styleUrl: './registration-confirmation.page.css',
})
export class RegistrationConfirmationPage {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);

  protected readonly loading = signal(true);
  protected readonly status = signal<ConfirmationResponse['status'] | 'error'>('confirmed');
  protected readonly name = signal('');
  protected readonly heading = computed(() => {
    if (this.status() === 'already-confirmed') {
      return 'Już wcześniej potwierdziłeś rejestrację. Dziękujemy!';
    }

    if (this.status() === 'error') {
      return 'Nie udało się potwierdzić rejestracji.';
    }

    return `Dziękujemy za rejestrację, ${this.name()}.`;
  });

  constructor() {
    const token = this.route.snapshot.queryParamMap.get('token');

    if (!token) {
      this.status.set('error');
      this.loading.set(false);
      return;
    }

    this.http.get<ConfirmationResponse>(`/api/auth/confirm-email/${encodeURIComponent(token)}`).subscribe({
      next: (response) => {
        this.name.set(response.name);
        this.status.set(response.status);
        this.loading.set(false);
      },
      error: () => {
        this.status.set('error');
        this.loading.set(false);
      },
    });
  }
}
