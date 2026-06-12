import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

import { NotificationSnackbarComponent } from '../shared/notification-snackbar/notification-snackbar.component';
import { NotificationData, NotificationType } from './notification.model';

export { NotificationType } from './notification.model';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly snackBar = inject(MatSnackBar);

  show(message: string, type: NotificationType = NotificationType.Info): void {
    this.snackBar.openFromComponent(NotificationSnackbarComponent, {
      data: { message, type } satisfies NotificationData,
      duration: type === NotificationType.Error ? 7000 : 4500,
      horizontalPosition: 'end',
      verticalPosition: 'top',
      panelClass: ['app-notification-panel', `is-${type}`],
    });
  }

  success(message: string): void {
    this.show(message, NotificationType.Success);
  }

  warning(message: string): void {
    this.show(message, NotificationType.Warning);
  }

  error(message: string): void {
    this.show(message, NotificationType.Error);
  }
}
