/**
 * Returns the number in international format (`+995599123456`), or null when it
 * is not valid. Georgian numbers may be typed with or without +995; numbers from
 * other countries need the "+". Mirrors `normalizePhone` in the backend's
 * orders.controller.js.
 */
export function normalizePhone(value: string): string | null {
  const compact = value.replace(/[\s().-]/g, '');
  const georgian = /^(?:\+?995|0)?([345]\d{8})$/.exec(compact);
  if (georgian) return `+995${georgian[1]}`;
  return /^\+(?!995)[1-9]\d{7,14}$/.test(compact) ? compact : null;
}

/** `+995599123456` → `+995 599 12 34 56`; other countries are left as they are. */
export function formatPhone(phone: string): string {
  return phone.replace(/^(\+995)(\d{3})(\d{2})(\d{2})(\d{2})$/, '$1 $2 $3 $4 $5');
}
