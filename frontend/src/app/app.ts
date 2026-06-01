import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { AccessibilityPanelComponent } from './layout/accessibility-panel.component';
import { BreadcrumbsComponent } from './layout/breadcrumbs.component';
import { ShellTextService } from './layout/shell-text.service';
import { SiteFooterComponent } from './layout/site-footer.component';
import { SiteHeaderComponent } from './layout/site-header.component';

@Component({
  selector: 'app-root',
  imports: [AccessibilityPanelComponent, BreadcrumbsComponent, RouterOutlet, SiteFooterComponent, SiteHeaderComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly text = inject(ShellTextService).text;
}
