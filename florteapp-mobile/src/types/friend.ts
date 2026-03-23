export interface Friend {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl?: string | null;
  headline?: string | null;
  role?: string;
}

export type FriendRequestStatus = 'pending' | 'accepted' | 'rejected';

export interface FriendRequest {
  id: string;
  senderId: string;
  receiverId: string;
  status: FriendRequestStatus;
  createdAt: string;
  updatedAt?: string;
  sender?: { id: string; firstName?: string; lastName?: string; avatarUrl?: string | null };
  receiver?: { id: string; firstName?: string; lastName?: string; avatarUrl?: string | null };
}
