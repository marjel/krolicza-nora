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
import { AdminArticleComment, AdminPage } from '../admin/admin-api.service';

@Component({
  selector: 'app-admin-blog-editor',
  imports: [FormsModule, MatButtonModule, MatCheckboxModule, MatFormFieldModule, MatInputModule, MatOptionModule, MatSelectModule, MatTabsModule, RichTextEditorComponent],
  templateUrl: './admin-blog-editor.component.html',
  styles: [':host { display: block; min-width: 0; max-width: 100%; }'],
})
export class AdminBlogEditorComponent {
  readonly languages = input.required<readonly string[]>();
  readonly blogPage = input<AdminPage>();
  readonly articles = input.required<AdminPage[]>();
  readonly selectedArticle = input<AdminPage>();
  readonly selectedArticleSlug = input<string | null>(null);
  readonly comments = input.required<AdminArticleComment[]>();
  readonly newArticleSlug = input('');

  readonly newArticleSlugChange = output<string>();
  readonly createArticle = output<void>();
  readonly selectArticle = output<string>();
  readonly savePage = output<AdminPage>();
  readonly chooseShortImage = output<AdminPage>();
  readonly chooseLongImage = output<{ article: AdminPage; language: string }>();
  readonly moderateComment = output<{ comment: AdminArticleComment; status: AdminArticleComment['status'] }>();
}
