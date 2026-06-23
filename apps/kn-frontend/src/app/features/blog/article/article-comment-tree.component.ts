import { DatePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { BlogArticleComment } from '../../../core/cms-content';

@Component({
  selector: 'app-article-comment-tree',
  imports: [DatePipe, FormsModule, MatButtonModule, MatIconModule],
  templateUrl: './article-comment-tree.component.html',
  styleUrl: './article-comment-tree.component.css',
})
export class ArticleCommentTreeComponent {
  readonly comments = input.required<BlogArticleComment[]>();
  readonly canComment = input(false);
  readonly currentUsername = input('');
  readonly isAdmin = input(false);
  readonly replyBodies = input<Record<number, string>>({});
  readonly replyChange = output<{ commentId: number; body: string }>();
  readonly replySubmit = output<number>();
  readonly vote = output<{ commentId: number; value: 1 | -1 }>();
  readonly deleteComment = output<number>();

  protected canDelete(comment: BlogArticleComment): boolean {
    return this.isAdmin() || (Boolean(this.currentUsername()) && comment.author === this.currentUsername());
  }
}
