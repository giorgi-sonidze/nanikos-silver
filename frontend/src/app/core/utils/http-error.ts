import { HttpErrorResponse } from '@angular/common/http';

/**
 * Extracts a user-facing Georgian message from an HTTP error. The backend
 * already responds with `{ message: '...' }` in Georgian, so prefer that.
 */
export function errorMessage(err: unknown, fallback = 'დაფიქსირდა შეცდომა. სცადეთ თავიდან.'): string {
  if (err instanceof HttpErrorResponse) {
    // No response at all: err.error is the browser's own English exception.
    if (err.status === 0) {
      return 'სერვერთან კავშირი ვერ დამყარდა. შეამოწმეთ ინტერნეტი ან სცადეთ მოგვიანებით.';
    }
    const body = err.error as { message?: unknown } | null;
    if (body && typeof body.message === 'string' && body.message.trim()) {
      return body.message;
    }
    switch (err.status) {
      case 401:
        return 'ავტორიზაცია აუცილებელია.';
      case 403:
        return 'ამ მოქმედების უფლება არ გაქვთ.';
      case 404:
        return 'მოთხოვნილი ჩანაწერი ვერ მოიძებნა.';
      case 413:
        return 'ფაილი ძალიან დიდია.';
      default:
        if (err.status >= 500) return 'სერვერის შიდა შეცდომა. სცადეთ მოგვიანებით.';
    }
  }
  return fallback;
}
