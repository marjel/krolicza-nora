import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatOptionModule } from '@angular/material/core';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';

import { RichTextEditorComponent } from '../../../shared/rich-text-editor/rich-text-editor.component';
import { AdminPage, AdminPageSection } from '../admin/admin-api.service';
import { ContentPageOption, FolderOption } from '../admin/admin-view.models';

@Component({
  selector: 'app-admin-content-editor',
  imports: [
    FormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatOptionModule,
    MatSelectModule,
    MatTabsModule,
    RichTextEditorComponent,
  ],
  templateUrl: './admin-content-editor.component.html',
  styles: [':host { display: block; min-width: 0; max-width: 100%; }'],
})
export class AdminContentEditorComponent {
  readonly languages = input.required<readonly string[]>();
  readonly pageOptions = input.required<ContentPageOption[]>();
  readonly selectedPage = input<AdminPage>();
  readonly selectedPageSlug = input<string | null>(null);
  readonly folderOptions = input.required<FolderOption[]>();
  readonly newSlug = input('');
  readonly newTemplate = input('page');

  readonly newSlugChange = output<string>();
  readonly newTemplateChange = output<string>();
  readonly createPage = output<void>();
  readonly selectPage = output<string>();
  readonly savePage = output<AdminPage>();
  readonly addSection = output<AdminPage>();
  readonly addSectionMedia = output<AdminPageSection>();
  readonly addSectionMediaFromLibrary = output<AdminPageSection>();
  readonly removeSectionMedia = output<{ section: AdminPageSection; index: number }>();

  protected folderOptionLabel(option: FolderOption): string {
    return `${'-- '.repeat(option.depth)}${option.name}`;
  }
}
