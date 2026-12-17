import { Pipe, PipeTransform } from '@angular/core';

const formatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** Formats a number as Georgian Lari, e.g. `1 250 ₾`. */
@Pipe({ name: 'gel' })
export class GelPipe implements PipeTransform {
  transform(value: number | string | null | undefined): string {
    const n = Number(value);
    if (value === null || value === undefined || Number.isNaN(n)) return '—';
    return `${formatter.format(n).replace(/,/g, ' ')} ₾`;
  }
}
