import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { ContentActionBarComponent, ContentTagsComponent } from '@krolicza-nora/ui';

import { CmsAsideContent, CmsPageContent } from '../../../core/cms-content';
import { formatAccountNumber, parseCmsRows } from '../../../core/cms-rows';

/**
 * "Konto fundacji": direct bank transfers. Everything comes from the CMS page:
 * - page text and buttons: the introduction,
 * - right panel: the transfer card, written as "**Label:** value" lines; a line whose value
 *   is an account number is shown large, with a copy button,
 * - sections: small tiles next to the card (icon, title, text, link or buttons).
 */
@Component({
  selector: 'app-transfer-page-template',
  imports: [MatIconModule, RouterLink, ContentActionBarComponent, ContentTagsComponent],
  templateUrl: './transfer-page-template.component.html',
  styleUrl: './transfer-page-template.component.css',
})
export class TransferPageTemplateComponent {
  readonly content = input.required<CmsPageContent>();
  private readonly document = inject(DOCUMENT);

  protected readonly card = computed(() => this.content().rightBlock ?? null);
  protected readonly rows = computed(() => parseCmsRows(this.card()?.body));
  /** The account number just copied, for the "Skopiowano" state of its button. */
  protected readonly copied = signal<string | null>(null);
  private copiedTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.copiedTimer));
  }

  protected formatAccount(digits: string): string {
    return formatAccountNumber(digits);
  }

  protected realTitle(block: CmsAsideContent): string {
    return block.title && block.title !== block.key && !/^section-\d+$/.test(block.title) ? block.title : '';
  }

  protected tileUrl(section: CmsAsideContent): string {
    return section.linkUrl || '';
  }

  protected async copy(digits: string): Promise<void> {
    const copiedWithApi = await this.document.defaultView?.navigator.clipboard?.writeText(digits).then(
      () => true,
      () => false,
    );
    if (!copiedWithApi) this.copyWithSelection(digits);

    this.copied.set(digits);
    clearTimeout(this.copiedTimer);
    this.copiedTimer = setTimeout(() => this.copied.set(null), 2500);
  }

  /** Fallback for browsers without the Clipboard API (or outside a secure context). */
  private copyWithSelection(text: string): void {
    const field = this.document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    this.document.body.appendChild(field);
    field.select();
    this.document.execCommand('copy');
    field.remove();
  }
}
