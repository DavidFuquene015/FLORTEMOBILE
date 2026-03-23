import { api } from './client';
import type { Project, CreateProjectPayload, UpdateProjectPayload } from '../types/project';

interface ProjectsResponse {
  success: boolean;
  projects: Project[];
}

interface ProjectResponse {
  success: boolean;
  project: Project;
}

export async function listMyProjects(): Promise<Project[]> {
  const { data } = await api.get<ProjectsResponse>('/projects/me');
  return Array.isArray(data?.projects) ? data.projects : [];
}

export async function createProject(payload: CreateProjectPayload): Promise<Project> {
  const { data } = await api.post<ProjectResponse>('/projects', payload);
  if (!data?.project) {
    throw new Error('No se pudo crear el proyecto.');
  }
  return data.project;
}

export async function updateProject(projectId: string, payload: UpdateProjectPayload): Promise<Project> {
  const { data } = await api.put<ProjectResponse>(`/projects/${projectId}`, payload);
  if (!data?.project) {
    throw new Error('No se pudo actualizar el proyecto.');
  }
  return data.project;
}

export async function deleteProject(projectId: string): Promise<void> {
  await api.delete(`/projects/${projectId}`);
}

