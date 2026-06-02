import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { ContentApiService } from '../../core/content-api.service';
import { fallbackNavigation } from '../../core/cms-fallback.data';
import { ShellTextService } from '../shell-text.service';

@Component({
  selector: 'app-site-footer',
  imports: [RouterLink],
  templateUrl: './site-footer.component.html',
  styleUrl: './site-footer.component.css',
})
export class SiteFooterComponent {
  private readonly contentApi = inject(ContentApiService);
  protected readonly text = inject(ShellTextService).text;
  protected readonly navigation = toSignal(this.contentApi.getNavigation(), { initialValue: fallbackNavigation });
  protected readonly mainNavLinks = computed(() => this.navigation().main);
  protected readonly utilityLinks = computed(() => this.navigation().utility);
}
