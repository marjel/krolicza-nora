import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { ContentApiService } from '../../../core/content-api.service';
import { fallbackHomeContent } from '../../../core/cms-fallback.data';
import { ContentAsideComponent } from '../../../shared/content-aside/content-aside.component';

@Component({
  selector: 'app-home-page',
  imports: [MatIconModule, RouterLink, ContentAsideComponent],
  templateUrl: './home.page.html',
})
export class HomePage {
  private readonly contentApi = inject(ContentApiService);
  protected readonly content = toSignal(this.contentApi.getHome(), { initialValue: fallbackHomeContent });
}
