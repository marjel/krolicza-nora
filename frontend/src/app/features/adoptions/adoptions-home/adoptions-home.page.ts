import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { SurfaceCardComponent } from '../../../shared/surface-card/surface-card.component';

@Component({
  selector: 'app-adoptions-home-page',
  imports: [MatIconModule, RouterLink, SurfaceCardComponent],
  templateUrl: './adoptions-home.page.html',
})
export class AdoptionsHomePage {
  protected readonly sections = [
    { icon: 'pets', title: 'Króliczki do adopcji', body: 'Przeglądaj profile i filtruj je według potrzeb oraz warunków przyszłego domu.', path: '/adopcje/kroliczki' },
    { icon: 'map', title: 'Wyszukiwarka na mapie', body: 'Znajdź fundacje, domy tymczasowe i króliczki w wybranym regionie.', path: '/adopcje/mapa' },
    { icon: 'favorite', title: 'Kreator opiekuna', body: 'Opowiedz o domu i możliwościach opieki, aby znaleźć najlepiej dopasowane profile.', path: '/adopcje/kreator-opiekuna' },
  ];
}
