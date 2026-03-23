export type ReactionType = 'like' | 'celebrate' | 'love' | 'insightful' | 'support';

export interface FeedAuthor {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  headline: string | null;
}

export interface FeedComment {
  id: string;
  postId: string;
  userId: string;
  content: string;
  attachmentUrl: string | null;
  createdAt: string;
  author: FeedAuthor;
}

export interface PostMetrics {
  reactionCount: number;
  commentCount: number;
  shareCount: number;
  viewerReaction: ReactionType | null;
  isSaved: boolean;
}

export interface FeedAttachment {
  id: string;
  postId: string;
  url: string;
  mimeType: string | null;
  createdAt: string;
}

export interface FeedPostAggregate {
  id: string;
  authorId: string;
  content: string;
  mediaUrl: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  author: FeedAuthor;
  reactionCount: number;
  commentCount: number;
  shareCount: number;
  viewerReaction: ReactionType | null;
  isSaved: boolean;
  latestComments?: FeedComment[];
  attachments?: FeedAttachment[];
}
