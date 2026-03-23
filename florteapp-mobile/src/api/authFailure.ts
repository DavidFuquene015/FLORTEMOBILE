/**
 * Cuando el refresh del token falla (401), el cliente API llama a este callback
 * para que la app cierre sesión y muestre la pantalla de login.
 */
let onAuthFailure: (() => void) | null = null;

export function setOnAuthFailure(callback: (() => void) | null): void {
  onAuthFailure = callback;
}

export function notifyAuthFailure(): void {
  onAuthFailure?.();
}
