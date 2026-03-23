import { API_BASE_URL } from '../config/api';

export function resolveAssetUrl(url: string | null | undefined): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const base = API_BASE_URL.replace(/\/api\/?$/, '');
  return base + (url.startsWith('/') ? url : `/${url}`);
}
