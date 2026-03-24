export type GroupMemberRole = 'member' | 'mentor' | 'admin';

export interface GroupMemberProfile {
  userId: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  role: GroupMemberRole;
  joinedAt: string;
}

export interface Group {
  id: string;
  name: string;
  description?: string | null;
  coverImage?: string | null;
  iconUrl?: string | null;
  createdBy: string;
  createdAt: string;
  memberCount?: number;
  onlineCount?: number;
}

export interface CreateGroupPayload {
  name: string;
  description?: string;
}
