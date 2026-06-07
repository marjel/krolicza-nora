import { Component } from '@angular/core';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';

import { SurfaceCardComponent } from '../../../shared/surface-card/surface-card.component';

@Component({
  selector: 'app-adoption-list-page',
  imports: [MatCheckboxModule, MatIconModule, MatSelectModule, SurfaceCardComponent],
  templateUrl: './adoption-list.page.html',
})
export class AdoptionListPage {
  protected readonly rabbits = [
    { name: 'Pola i Tola', location: 'Warszawa', details: 'Para nierozłączna · dorosłe · po zabiegach', icon: 'favorite' },
    { name: 'Mietek', location: 'Kraków', details: 'Senior · spokojny dom · leczenie stomatologiczne', icon: 'medical_services' },
    { name: 'Luna', location: 'Poznań', details: 'Młoda · może zamieszkać z króliczym towarzyszem', icon: 'pets' },
  ];
}
