import { Component } from '@angular/core';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-guardian-creator-page',
  imports: [MatCheckboxModule, MatIconModule],
  templateUrl: './guardian-creator.page.html',
})
export class GuardianCreatorPage {}
