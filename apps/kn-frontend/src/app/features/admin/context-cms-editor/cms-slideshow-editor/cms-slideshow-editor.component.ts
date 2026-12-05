import { Component, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';

import { ConfirmationService } from '../../../../core/confirmation.service';
import { ImageLibraryService } from '../../../../shared/image-library-dialog/image-library.service';
import { RichTextEditorComponent } from '../../../../shared/rich-text-editor/rich-text-editor.component';
import { AdminMenuItem, AdminPage, AdminSlideshowSlide } from '../../admin/admin-api.service';
import { CmsHierarchyOption } from '../cms-hierarchy';
import { ImageFocusPickerComponent } from '../image-focus-picker/image-focus-picker.component';

@Component({
  selector: 'app-cms-slideshow-editor',
  imports: [FormsModule, MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, MatTabsModule, ImageFocusPickerComponent, RichTextEditorComponent],
  templateUrl: './cms-slideshow-editor.component.html',
  styleUrl: './cms-slideshow-editor.component.css',
})
export class CmsSlideshowEditorComponent {
  private readonly confirmation = inject(ConfirmationService);
  private readonly imageLibrary = inject(ImageLibraryService);

  readonly page = input.required<AdminPage>();
  readonly languages = input.required<readonly string[]>();
  readonly linkOptions = input.required<CmsHierarchyOption<AdminMenuItem>[]>();

  protected addSlide(): void {
    this.imageLibrary.openMany('Wybierz zdjęcia slideshow').subscribe((assets) => {
      if (!assets?.length) return;
      const slides = this.page().slideshow ?? [];
      for (const asset of assets) {
        slides.push({
          assetId: asset.id,
          name: asset.name,
          src: asset.src,
          alt: asset.alt ?? asset.name,
          textPosition: 'BOTTOM_LEFT',
          buttonPosition: 'BELOW',
          position: slides.length,
          translations: {
            pl: this.emptyTranslation(),
            en: this.emptyTranslation(),
          },
        });
      }
      this.page().slideshow = slides;
    });
  }

  protected replaceImage(slide: AdminSlideshowSlide): void {
    this.imageLibrary.open('Zmień zdjęcie slideshow').subscribe((asset) => {
      if (!asset) return;
      slide.assetId = asset.id;
      slide.name = asset.name;
      slide.src = asset.src;
      slide.alt = asset.alt ?? asset.name;
      slide.focusX = 50;
      slide.focusY = 50;
    });
  }

  protected removeSlide(index: number): void {
    this.confirmation.confirm({
      title: 'Usunąć slajd?',
      message: 'Czy na pewno chcesz usunąć ten slajd ze slideshow?',
      confirmLabel: 'Usuń',
      confirmIcon: 'delete',
    }).subscribe((confirmed) => {
      if (!confirmed) return;
      const slides = this.page().slideshow ?? [];
      slides.splice(index, 1);
      this.normalizePositions(slides);
      if (!slides.length) this.page().slideshowEnabled = false;
    });
  }

  protected moveSlide(index: number, offset: number): void {
    const slides = this.page().slideshow ?? [];
    const targetIndex = index + offset;
    if (targetIndex < 0 || targetIndex >= slides.length) return;
    [slides[index], slides[targetIndex]] = [slides[targetIndex], slides[index]];
    this.normalizePositions(slides);
  }

  protected linkOptionLabel(option: CmsHierarchyOption<AdminMenuItem>): string {
    return option.item.translations['pl']?.label || option.item.label;
  }

  private emptyTranslation() {
    return { body: '', buttonLabel: '', buttonUrl: '' };
  }

  private normalizePositions(slides: AdminSlideshowSlide[]): void {
    slides.forEach((slide, position) => slide.position = position);
  }
}
