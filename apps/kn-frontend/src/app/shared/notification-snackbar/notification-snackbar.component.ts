import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MAT_SNACK_BAR_DATA, MatSnackBarModule, MatSnackBarRef } from '@angular/material/snack-bar';

import { NotificationData, NotificationType } from '../../core/notification.model';

@Component({
  selector: 'app-notification-snackbar',
  imports: [MatButtonModule, MatIconModule, MatSnackBarModule],
  templateUrl: './notification-snackbar.component.html',
})
export class NotificationSnackbarComponent {
  protected readonly data = inject<NotificationData>(MAT_SNACK_BAR_DATA);
  private readonly snackBarRef = inject(MatSnackBarRef<NotificationSnackbarComponent>);

  protected readonly icon = computed(() => ({
    [NotificationType.Success]: 'check_circle',
    [NotificationType.Info]: 'info',
    [NotificationType.Warning]: 'warning',
    [NotificationType.Error]: 'error',
  })[this.data.type]);

  protected close(): void {
    this.snackBarRef.dismiss();
  }
}
