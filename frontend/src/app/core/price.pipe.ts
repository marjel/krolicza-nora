import { Pipe, PipeTransform } from '@angular/core';

type PriceSource = number | { priceCents?: number; price?: number } | null | undefined;

export const toPriceCents = (value: PriceSource): number => {
  if (typeof value === 'number') {
    return value;
  }

  if (typeof value?.priceCents === 'number') {
    return value.priceCents;
  }

  if (typeof value?.price === 'number') {
    return Math.round(value.price * 100);
  }

  return 0;
};

@Pipe({
  name: 'price',
  standalone: true,
})
export class PricePipe implements PipeTransform {
  transform(value: PriceSource): string {
    return `${(toPriceCents(value) / 100).toFixed(2)} zł`;
  }
}
