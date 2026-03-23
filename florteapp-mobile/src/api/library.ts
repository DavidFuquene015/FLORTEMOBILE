import { api } from './client';
import type { LibraryResource } from '../types/library';

interface ListResponse {
  success: boolean;
  resources: LibraryResource[];
}

export async function fetchLibraryResources(): Promise<LibraryResource[]> {
  const { data } = await api.get<ListResponse>('/library');
  return data.resources ?? [];
}

export async function searchLibraryResources(q: string): Promise<LibraryResource[]> {
  const { data } = await api.get<ListResponse>('/library/search', { params: { q } });
  return data.resources ?? [];
}

export async function fetchMyLibraryResources(): Promise<LibraryResource[]> {
  const { data } = await api.get<ListResponse>('/library/me');
  return data.resources ?? [];
}
