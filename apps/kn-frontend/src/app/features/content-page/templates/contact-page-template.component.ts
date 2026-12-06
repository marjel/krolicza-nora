import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ContentActionBarComponent, ContentMediaComponent, ContentTagsComponent } from '@krolicza-nora/ui';

import { AuthStore } from '../../../core/auth.store';
import { CmsAsideContent, CmsPageContent } from '../../../core/cms-content';
import { splitParagraphLines } from '../../../core/cms-rows';

@Component({
  selector: 'app-contact-page-template',
  imports: [
    FormsModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    ContentActionBarComponent,
    ContentMediaComponent,
    ContentTagsComponent,
  ],
  templateUrl: './contact-page-template.component.html',
  styleUrl: './contact-page-template.component.css',
})
export class ContactPageTemplateComponent {
  readonly content = input.required<CmsPageContent>();
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthStore);

  protected readonly email = signal('');
  protected readonly title = signal('');
  protected readonly topic = signal('zapytanie');
  protected readonly message = signal('');
  protected readonly contactStatus = signal('');
  protected readonly isSending = signal(false);
  protected readonly isLoggedIn = this.auth.isLoggedIn;
  protected readonly currentEmail = computed(() => this.auth.user()?.email ?? '');

  /** Contact tiles: the link of a CMS section (mailto:, tel: or a page). */
  protected tileUrl(section: CmsAsideContent): string {
    return section.linkUrl || section.buttons?.[0]?.url || '';
  }

  /** What the tile shows under its title: the link label, else the address without "mailto:". */
  protected tileLabel(section: CmsAsideContent): string {
    const label = section.linkLabel || section.buttons?.[0]?.label;
    if (label) return label;
    return this.tileUrl(section).replace(/^(mailto|tel):/, '');
  }

  /** The API stores the section key as the title when none was given; never show it. */
  /** Registry lines typed with Shift+Enter become separate label / value rows. */
  protected registryHtml(body: string | null | undefined): string {
    return splitParagraphLines(body);
  }

  protected realTitle(block: CmsAsideContent): string {
    return block.title && block.title !== block.key && !/^section-\d+$/.test(block.title) ? block.title : '';
  }

  protected normalizedImageAlign(): string {
    const alignment = this.content().main?.imageAlign;
    return alignment === 'top_right' ? 'top-right' : alignment === 'left' || alignment === 'right' ? alignment : 'top-left';
  }

  protected clearContact(): void {
    this.title.set('');
    this.message.set('');
    this.contactStatus.set('');
    if (!this.isLoggedIn()) {
      this.email.set('');
    }
  }

  protected submitContact(): void {
    this.contactStatus.set('Wysyłanie wiadomości...');
    this.isSending.set(true);
    this.http.post('/api/cms/contact', {
      email: this.isLoggedIn() ? this.currentEmail() : this.email(),
      title: this.title(),
      topic: this.topic(),
      message: this.message(),
    }).subscribe({
      next: () => {
        this.contactStatus.set('Wiadomość została wysłana.');
        this.title.set('');
        this.message.set('');
        if (!this.isLoggedIn()) {
          this.email.set('');
        }
        this.isSending.set(false);
      },
      error: (error) => {
        this.contactStatus.set(this.errorMessage(error, 'Nie udało się wysłać wiadomości. Sprawdź pola formularza i spróbuj ponownie.'));
        this.isSending.set(false);
      },
    });
  }

  private errorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const response = error.error as { message?: string | string[] } | undefined;
      const message = response?.message;
      if (Array.isArray(message)) {
        return message.join(' ');
      }
      return message || fallback;
    }
    return fallback;
  }
}
