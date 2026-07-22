import { DecimalPipe, PercentPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { AdminApiService, SearchConsoleStats } from '../admin/admin-api.service';

@Component({
  selector: 'app-search-console-page',
  imports: [
    DecimalPipe,
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    PercentPipe,
  ],
  templateUrl: './search-console.page.html',
  styleUrl: './search-console.page.css',
})
export class SearchConsolePage {
  private readonly adminApi = inject(AdminApiService);

  protected readonly dimensionOptions = [
    { value: 'query', label: 'Zapytania' },
    { value: 'page', label: 'Strony' },
    { value: 'date', label: 'Dni' },
    { value: 'device', label: 'Urządzenia' },
    { value: 'country', label: 'Kraje' },
  ];
  protected readonly startDate = signal(this.relativeDate(-29));
  protected readonly endDate = signal(this.relativeDate(-2));
  protected readonly dimensions = signal<string[]>(['query']);
  protected readonly rowLimit = signal(25);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly stats = signal<SearchConsoleStats | null>(null);
  protected readonly rows = computed(() => this.stats()?.rows ?? []);

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');

    this.adminApi.getSearchConsoleStats({
      startDate: this.startDate(),
      endDate: this.endDate(),
      dimensions: this.dimensions(),
      rowLimit: this.rowLimit(),
    }).subscribe({
      next: (stats) => {
        this.stats.set(stats);
        this.loading.set(false);
      },
      error: (error) => {
        this.error.set(this.errorMessage(error));
        this.loading.set(false);
      },
    });
  }

  protected keyLabel(keys: string[]): string {
    return keys.join(' / ') || '-';
  }

  private errorMessage(error: unknown): string {
    const fallback = 'Nie udało się pobrać danych z Google Search Console.';
    if (!(error instanceof HttpErrorResponse)) return fallback;
    const message = (error.error as { message?: string | string[] } | undefined)?.message;
    return (Array.isArray(message) ? message.join(' ') : message) || fallback;
  }

  private relativeDate(offsetDays: number): string {
    const date = new Date();
    date.setDate(date.getDate() + offsetDays);
    return date.toISOString().slice(0, 10);
  }
}
