import { InjectionToken } from '@angular/core';
export type AppVariant = 'content' | 'commerce';
export const APP_VARIANT = new InjectionToken<AppVariant>('APP_VARIANT');
