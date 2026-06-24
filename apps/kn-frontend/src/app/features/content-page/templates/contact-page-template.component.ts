import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ContentActionBarComponent, ContentAsideComponent, ContentMediaComponent, ContentTagsComponent } from '@krolicza-nora/ui';

import { AuthStore } from '../../../core/auth.store';
import { CmsPageContent } from '../../../core/cms-content';

@Component({
  selector: 'app-contact-page-template',
  imports: [
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    ContentActionBarComponent,
    ContentAsideComponent,
    ContentMediaComponent,
    ContentTagsComponent,
  ],
  templateUrl: './contact-page-template.component.html',
  styleUrl: './contact-page-template.component.css',
})
export class ContactPageTemplateComponent {
  readonly content = input.required<CmsPageContent>();
  private readonly auth = inject(AuthStore);

  protected readonly email = signal('');
  protected readonly title = signal('');
  protected readonly topic = signal('zapytanie');
  protected readonly message = signal('');
  protected readonly isLoggedIn = this.auth.isLoggedIn;
  protected readonly currentEmail = computed(() => this.auth.user()?.email ?? '');

  protected normalizedImageAlign(): string {
    const alignment = this.content().main?.imageAlign;
    return alignment === 'top_right' ? 'top-right' : alignment === 'left' || alignment === 'right' ? alignment : 'top-left';
  }

  protected submitContact(): void {
    this.title.set('');
    this.message.set('');
    if (!this.isLoggedIn()) {
      this.email.set('');
    }
  }
}
