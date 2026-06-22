import { Component, ViewEncapsulation, inject, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CKEditorModule } from '@ckeditor/ckeditor5-angular';
import {
  BlockQuote,
  Bold,
  ButtonView,
  ClassicEditor,
  Essentials,
  Heading,
  IconImageAssetManager,
  IconLink,
  Image,
  ImageCaption,
  ImageInsert,
  ImageStyle,
  ImageToolbar,
  ImageTextAlternative,
  Italic,
  Link,
  List,
  Paragraph,
  Plugin,
  Strikethrough,
  Underline,
  Undo,
} from 'ckeditor5';

import { ImageLibraryService } from '../image-library-dialog/image-library.service';
import { RichTextLinkService } from './rich-text-link.service';

class MediaLibraryPlugin extends Plugin {
  init(): void {
    const editor = this.editor;

    editor.ui.componentFactory.add('mediaLibrary', (locale) => {
      const button = new ButtonView(locale);
      button.set({
        label: 'Wstaw obraz z biblioteki',
        icon: IconImageAssetManager,
        tooltip: true,
      });
      button.on('execute', () => {
        const openLibrary = editor.config.get('mediaLibrary.open') as ((activeEditor: typeof editor) => void) | undefined;
        openLibrary?.(editor);
      });
      return button;
    });
  }
}

class CmsLinkPlugin extends Plugin {
  init(): void {
    const editor = this.editor;

    editor.ui.componentFactory.add('cmsLink', (locale) => {
      const button = new ButtonView(locale);
      button.set({
        label: 'Dodaj link',
        icon: IconLink,
        tooltip: true,
      });
      button.on('execute', () => {
        const openLink = editor.config.get('cmsLink.open') as ((activeEditor: typeof editor) => void) | undefined;
        openLink?.(editor);
      });
      return button;
    });
  }
}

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
  private readonly imageLibrary = inject(ImageLibraryService);
  private readonly linkService = inject(RichTextLinkService);

  readonly value = input('');
  readonly variant = input<'default' | 'short' | 'section'>('default');
  readonly valueChange = output<string>();

  protected readonly Editor = ClassicEditor;
  protected readonly config: any = {
    licenseKey: 'GPL',
    plugins: [
      Essentials,
      Paragraph,
      Heading,
      Bold,
      Italic,
      Underline,
      Strikethrough,
      Link,
      List,
      BlockQuote,
      Image,
      ImageCaption,
      ImageInsert,
      ImageStyle,
      ImageTextAlternative,
      ImageToolbar,
      MediaLibraryPlugin,
      CmsLinkPlugin,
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
      'underline',
      'strikethrough',
      'cmsLink',
      '|',
      'bulletedList',
      'numberedList',
      'blockQuote',
      '|',
      'mediaLibrary',
      'imageStyle:alignLeft',
      'imageStyle:alignRight',
      'imageStyle:side',
    ],
    image: {
      styles: {
        options: [
          'inline',
          'block',
          'side',
          'alignLeft',
          'alignRight',
        ],
      },
      toolbar: [
        'imageStyle:inline',
        'imageStyle:block',
        'imageStyle:side',
        'imageStyle:alignLeft',
        'imageStyle:alignRight',
        '|',
        'toggleImageCaption',
        'imageTextAlternative',
      ],
    },
    heading: {
      options: [
        { model: 'paragraph', title: 'Akapit', class: 'ck-heading_paragraph' },
        { model: 'heading1', view: 'h2', title: 'Nagłówek sekcji', class: 'ck-heading_heading1' },
        { model: 'heading2', view: 'h3', title: 'Nagłówek pomocniczy', class: 'ck-heading_heading2' },
        { model: 'heading3', view: 'h4', title: 'Mały nagłówek', class: 'ck-heading_heading3' },
      ],
    },
    link: {
      decorators: {
        isExternal: {
          mode: 'manual',
          label: 'Otwórz w nowej karcie',
          attributes: {
            target: '_blank',
            rel: 'noopener noreferrer',
          },
        },
      },
    },
    cmsLink: {
      open: (editor: ClassicEditor) => {
        this.linkService.open().subscribe((result) => {
          if (!result) return;
          if (editor.model.document.selection.isCollapsed) {
            editor.model.change((writer) => {
              const attributes: Record<string, string | boolean> = { linkHref: result.url };
              if (result.external) {
                attributes['linkIsExternal'] = true;
              }
              editor.model.insertContent(writer.createText(result.url, attributes));
            });
          } else {
            editor.execute('link', result.url, { linkIsExternal: result.external });
          }
          editor.editing.view.focus();
        });
      },
    },
    mediaLibrary: {
      open: (editor: ClassicEditor) => {
        this.imageLibrary.open('Wybierz obraz do treści').subscribe((asset) => {
          if (!asset) return;
          editor.execute('insertImage', {
            source: [{
              src: asset.src,
              alt: asset.alt ?? asset.name,
            }],
          });
          editor.editing.view.focus();
        });
      },
    },
  };
}
