import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { AdminMenuItem } from '../../features/admin/admin/admin-api.service';
import { CmsHierarchyOption } from '../../features/admin/context-cms-editor/cms-hierarchy';

export interface RichTextLinkDialogData {
  options: CmsHierarchyOption<AdminMenuItem>[];
}

export interface RichTextLinkDialogResult {
  url: string;
  external: boolean;
}

@Component({
  selector: 'app-rich-text-link-dialog',
  imports: [FormsModule, MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>Dodaj link</h2>
    <mat-dialog-content class="rich-text-link-dialog">
      <mat-form-field>
        <mat-label>Strona w serwisie</mat-label>
        <mat-select [(ngModel)]="internalUrl">
          <mat-option value="/">root</mat-option>
          @for (option of data.options; track option.item.id) {
            <mat-option [value]="option.item.path">
              <span class="cms-hierarchy-option" [style.--cms-depth]="option.depth">{{ option.item.label }}</span>
            </mat-option>
          }
        </mat-select>
      </mat-form-field>

      <div class="rich-text-link-separator">lub</div>

      <mat-form-field>
        <mat-label>Własny adres URL</mat-label>
        <input matInput [(ngModel)]="externalUrl" placeholder="https://example.com" />
      </mat-form-field>
      <p>Własny adres otworzy się w nowej karcie.</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>Anuluj</button>
      <button mat-flat-button type="button" [disabled]="!externalUrl.trim() && !internalUrl" (click)="submit()">Dodaj link</button>
    </mat-dialog-actions>
  `,
  styles: `
    .rich-text-link-dialog {
      display: grid;
      gap: 1rem;
      min-width: min(34rem, 80vw);
    }

    .rich-text-link-dialog mat-form-field {
      width: 100%;
    }

    .rich-text-link-dialog p,
    .rich-text-link-separator {
      margin: 0;
      color: var(--color-text-muted);
    }
  `,
})
export class RichTextLinkDialogComponent {
  protected readonly data = inject<RichTextLinkDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<RichTextLinkDialogComponent, RichTextLinkDialogResult>);

  protected internalUrl = '';
  protected externalUrl = '';

  protected submit(): void {
    const externalUrl = this.externalUrl.trim();
    this.dialogRef.close(externalUrl
      ? { url: externalUrl, external: true }
      : { url: this.internalUrl, external: false });
  }
}
