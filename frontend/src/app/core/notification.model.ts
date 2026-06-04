export enum NotificationType {
  Success = 'success',
  Info = 'info',
  Warning = 'warning',
  Error = 'error',
}

export interface NotificationData {
  message: string;
  type: NotificationType;
}
