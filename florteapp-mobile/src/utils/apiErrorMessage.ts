import axios from 'axios';

/**
 * Extrae un mensaje legible de errores de API (Axios u otros).
 */
export function getApiErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: unknown; errors?: unknown } | undefined;
    if (typeof data?.message === 'string' && data.message.trim()) {
      return data.message;
    }
    if (err.response?.status === 500) {
      return 'Error del servidor. Si acabas de actualizar la app o el backend, espera un momento y vuelve a intentar.';
    }
    if (typeof err.message === 'string' && err.message !== 'Request failed with status code 500') {
      return err.message;
    }
    return fallback;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}
