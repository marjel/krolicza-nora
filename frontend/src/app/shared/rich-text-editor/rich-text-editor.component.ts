import { Component, ViewEncapsulation, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CKEditorModule } from '@ckeditor/ckeditor5-angular';
import {
  BlockQuote,
  Bold,
  ClassicEditor,
  Essentials,
  Heading,
  Image,
  ImageCaption,
  ImageInsertViaUrl,
  ImageStyle,
  ImageToolbar,
  Italic,
  Link,
  List,
  Paragraph,
  Undo,
} from 'ckeditor5';

@Component({
  selector: 'app-rich-text-editor',
  imports: [CKEditorModule, FormsModule],
  styleUrl: './rich-text-editor.component.css',
  encapsulation: ViewEncapsulation.None,
  template: `
    <ckeditor
      [class.rich-text-editor-short]="variant() === 'short'"
      [class.rich-text-editor-section]="variant() === 'section'"
      [editor]="Editor"
      [config]="config"
      [ngModel]="value()"
      [ngModelOptions]="{ standalone: true }"
      (ngModelChange)="valueChange.emit($event)"
    />
  `,
})
export class RichTextEditorComponent {
  readonly value = input('');
  readonly variant = input<'default' | 'short' | 'section'>('default');
  readonly valueChange = output<string>();

  protected readonly Editor = ClassicEditor;
  protected readonly config = {
    licenseKey: 'GPL',
    plugins: [
      Essentials,
      Paragraph,
      Heading,
      Bold,
      Italic,
      Link,
      List,
      BlockQuote,
      Image,
      ImageCaption,
      ImageStyle,
      ImageToolbar,
      ImageInsertViaUrl,
      Undo,
    ],
    toolbar: [
      'undo',
      'redo',
      '|',
      'heading',
      '|',
      'bold',
      'italic',
      'link',
      '|',
      'bulletedList',
      'numberedList',
      'blockQuote',
      '|',
      'insertImage',
    ],
    image: {
      toolbar: ['imageStyle:inline', 'imageStyle:block', 'imageStyle:side', '|', 'toggleImageCaption', 'imageTextAlternative'],
    },
  };
}
