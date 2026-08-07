import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';

import { AuthStore } from '../../../core/auth.store';
import { APP_VARIANT } from '../../../core/app-variant';
import { AccountDialogComponent, AccountDialogData } from './account-dialog.component';

@Component({
  selector: 'app-account-page',
  imports: [FormsModule, ReactiveFormsModule, MatButtonModule, MatDialogModule, MatFormFieldModule, MatIconModule, MatInputModule],
  templateUrl: './account.page.html',
})
export class AccountPage {
  private readonly dialog = inject(MatDialog);
  private readonly fb = inject(FormBuilder);
  protected readonly auth = inject(AuthStore);
  protected readonly variant = inject(APP_VARIANT);

  protected readonly status = signal('');
  protected readonly addresses = signal<Array<{ id: string; label: string; street: string; postalCode: string; city: string }>>([]);
  protected readonly profileForm = this.fb.nonNullable.group({ firstName: ['', Validators.required], lastName: ['', Validators.required], phone: ['', [Validators.required, Validators.pattern(/^\+?[0-9][0-9\s-]{7,14}$/)]], city: [''] });
  protected readonly addressForm = this.fb.nonNullable.group({ label: ['Dom', Validators.required], street: ['', Validators.required], postalCode: ['', [Validators.required, Validators.pattern(/^\d{2}-\d{3}$/)]], city: ['', Validators.required] });

  constructor() {
    effect(() => {
      const profile = this.auth.user()?.profile;
      if (!profile) return;
      this.profileForm.patchValue({ firstName: profile.firstName ?? '', lastName: profile.lastName ?? '', phone: profile.phone ?? '', city: profile.city ?? '' }, { emitEvent: false });
      this.addresses.set(profile.deliveryAddresses ?? []);
    });
  }

  protected openAccountDialog(mode: AccountDialogData['mode']): void {
    this.dialog.open(AccountDialogComponent, { data: { mode }, width: 'min(42rem, calc(100vw - 2rem))', maxWidth: 'calc(100vw - 2rem)', panelClass: 'app-dialog-panel' });
  }

  protected saveProfile(): void {
    if (this.profileForm.invalid) return;
    this.status.set('Zapisywanie danych…');
    this.auth.updateProfile({ ...this.profileForm.getRawValue(), deliveryAddresses: this.addresses() }).subscribe({ next: () => this.status.set('Dane konta zostały zapisane.'), error: () => this.status.set('Nie udało się zapisać danych.') });
  }

  protected addAddress(): void {
    if (this.addressForm.invalid) return;
    this.addresses.update((items) => [...items, { id: `address-${Date.now()}`, ...this.addressForm.getRawValue() }]);
    this.addressForm.reset({ label: 'Dom', street: '', postalCode: '', city: '' });
    this.saveProfile();
  }

  protected removeAddress(id: string): void {
    this.addresses.update((items) => items.filter((address) => address.id !== id));
    this.saveProfile();
  }
}
