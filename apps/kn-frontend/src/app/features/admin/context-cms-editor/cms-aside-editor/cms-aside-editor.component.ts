import { Component, inject, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';

import { ImageLibraryService } from '../../../../shared/image-library-dialog/image-library.service';
import { RichTextEditorComponent } from '../../../../shared/rich-text-editor/rich-text-editor.component';
import { AdminMenuItem, AdminPageSection } from '../../admin/admin-api.service';
import { CmsHierarchyOption } from '../cms-hierarchy';
import { ImageFocusPickerComponent } from '../image-focus-picker/image-focus-picker.component';

@Component({
  selector: 'app-cms-aside-editor',
  imports: [FormsModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatTabsModule, ImageFocusPickerComponent, RichTextEditorComponent],
  templateUrl: './cms-aside-editor.component.html',
  styleUrl: './cms-aside-editor.component.css',
})
export class CmsAsideEditorComponent {
  private readonly imageLibrary = inject(ImageLibraryService);

  readonly section = input.required<AdminPageSection>();
  readonly languages = input.required<readonly string[]>();
  readonly linkOptions = input.required<CmsHierarchyOption<AdminMenuItem>[]>();
  readonly remove = output<void>();

  protected chooseImage(): void {
    this.imageLibrary.open('Wybierz obraz sekcji').subscribe((asset) => {
      if (!asset) return;
      this.section().media = [{
        assetId: asset.id,
        name: asset.name,
      src: asset.src,
      alt: asset.alt ?? asset.name,
      description: '',
      kind: 'IMAGE',
        usage: 'BOTH',
        position: 0,
      }];
    });
  }

  protected removeImage(): void {
    this.section().media = [];
  }

  protected addButton(language: string): void {
    const translation = this.section().translations[language];
    translation.buttons = [...(translation.buttons ?? []), { label: '', url: '' }];
  }

  protected removeButton(language: string, index: number): void {
    const translation = this.section().translations[language];
    translation.buttons = (translation.buttons ?? []).filter((_, buttonIndex) => buttonIndex !== index);
  }

  protected linkOptionLabel(option: CmsHierarchyOption<AdminMenuItem>): string {
    return option.item.translations['pl']?.label || option.item.label;
  }
}
