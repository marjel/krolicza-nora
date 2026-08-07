import { Component, computed, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatStepperModule } from '@angular/material/stepper';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';

import { AuthStore } from '../../../core/auth.store';
import { CartStore } from '../../../core/cart.store';
import { CartDialogService } from '../../../core/cart-dialog.service';
import { CommerceApiService } from '../../../core/commerce-api.service';
import { PricePipe } from '../../../core/price.pipe';
import { ParcelPoint, ParcelPointMapComponent } from './parcel-point-map.component';
import { CartLineComponent } from '../../../shared/cart-line/cart-line.component';
import { AccountDialogComponent } from '../../account/account/account-dialog.component';

@Component({
  selector: 'app-checkout-page',
  imports: [
    CartLineComponent,
    ReactiveFormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatRadioModule,
    MatSelectModule,
    MatStepperModule,
    RouterLink,
    PricePipe,
    ParcelPointMapComponent,
  ],
  templateUrl: './checkout.page.html',
  styleUrl: './checkout.page.css',
})
export class CheckoutPage {
  private readonly fb = inject(FormBuilder);
  private readonly commerce = inject(CommerceApiService);
  private readonly dialog = inject(MatDialog);
  protected readonly auth = inject(AuthStore);
  protected readonly cart = inject(CartStore);
  protected readonly cartDialog = inject(CartDialogService);
  protected readonly submitting = signal(false);
  protected readonly error = signal('');
  protected readonly completedOrder = signal<{
    orderNumber: string;
    totalCents: number;
    emailSent: boolean;
  } | null>(null);
  protected readonly deliveryPrices: Record<string, number> = {
    HOME_INPOST: 1699,
    HOME_DPD: 1899,
    HOME_POCZTA: 1599,
    PARCEL_INPOST: 1299,
    PARCEL_DPD: 1399,
    PARCEL_POCZTA: 1199,
  };

  protected readonly customerForm = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.minLength(2)]],
    lastName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(/^\+?[0-9][0-9\s-]{7,14}$/)]],
    saveOnAccount: [false],
  });
  protected readonly deliveryForm = this.fb.nonNullable.group({
    type: ['HOME', Validators.required],
    carrier: ['INPOST', Validators.required],
    street: ['', Validators.required],
    postalCode: ['', [Validators.required, Validators.pattern(/^\d{2}-\d{3}$/)]],
    city: ['', Validators.required],
    lockerId: [''],
    lockerName: [''],
    lockerAddress: [''],
  });
  protected readonly paymentForm = this.fb.nonNullable.group({
    method: ['BLIK', Validators.required],
  });
  protected readonly consentForm = this.fb.nonNullable.group({
    terms: [false, Validators.requiredTrue],
    accountConsent: [false],
  });
  protected readonly deliveryCents = computed(
    () =>
      this.deliveryPrices[
        `${this.deliveryForm.controls.type.value}_${this.deliveryForm.controls.carrier.value}`
      ] ?? 0,
  );
  protected readonly grandTotal = computed(() => this.cart.totalCents() + this.deliveryCents());

  protected openAccountDialog(): void {
    this.dialog.open(AccountDialogComponent, {
      data: { mode: 'login' },
      width: 'min(42rem, calc(100vw - 2rem))',
      maxWidth: 'calc(100vw - 2rem)',
      panelClass: 'app-dialog-panel',
    });
  }

  protected selectParcelPoint(point: ParcelPoint): void {
    this.deliveryForm.patchValue({
      carrier: point.carrier,
      lockerId: point.id,
      lockerName: point.name,
      lockerAddress: point.address,
    });
  }
  protected deliveryValid(): boolean {
    const value = this.deliveryForm.getRawValue();
    return (
      this.deliveryForm.valid &&
      (value.type === 'HOME'
        ? Boolean(value.street && value.postalCode && value.city)
        : Boolean(value.lockerId))
    );
  }
  protected placeOrder(): void {
    if (
      !this.customerForm.valid ||
      !this.deliveryValid() ||
      !this.paymentForm.valid ||
      !this.consentForm.valid ||
      !this.cart.items().length
    ) {
      this.error.set('Uzupełnij poprawnie wszystkie wymagane pola.');
      return;
    }
    this.submitting.set(true);
    this.error.set('');
    const customer = this.customerForm.getRawValue();
    this.commerce
      .createOrder({
        customer,
        delivery: this.deliveryForm.getRawValue(),
        deliveryCents: this.deliveryCents(),
        paymentMethod: this.paymentForm.controls.method.value,
        acceptedTerms: this.consentForm.controls.terms.value,
        items: this.cart.items().map(({ id, quantity }) => ({ id, quantity })),
      })
      .subscribe({
        next: (order) => {
          if (customer.saveOnAccount && this.auth.isLoggedIn())
            this.auth
              .updateProfile({
                firstName: customer.firstName,
                lastName: customer.lastName,
                phone: customer.phone,
                city: this.deliveryForm.controls.city.value,
                deliveryAddresses:
                  this.deliveryForm.controls.type.value === 'HOME'
                    ? [
                        {
                          id: `address-${Date.now()}`,
                          label: 'Adres z zamówienia',
                          street: this.deliveryForm.controls.street.value,
                          postalCode: this.deliveryForm.controls.postalCode.value,
                          city: this.deliveryForm.controls.city.value,
                        },
                      ]
                    : (this.auth.user()?.profile?.deliveryAddresses ?? []),
              })
              .subscribe();
          this.completedOrder.set(order);
          this.cart.clear();
          this.submitting.set(false);
        },
        error: (error) => {
          this.error.set(
            error?.error?.message ?? 'Nie udało się złożyć zamówienia. Spróbuj ponownie.',
          );
          this.submitting.set(false);
        },
      });
  }
}
