import { api } from './client';
import type {
  FeedPostAggregate,
  FeedComment,
  PostMetrics,
  ReactionType,
} from '../types/feed';

interface ListFeedResponse {
  success: boolean;
  posts: FeedPostAggregate[];
}

interface CreatePostBody {
  content?: string;
  mediaUrl?: string | null;
  tags?: string[];
  attachments?: Array<{ url: string; mimeType?: string | null }>;
}

export async function fetchFeed(params?: {
  limit?: number;
  offset?: number;
}): Promise<FeedPostAggregate[]> {
  const { data } = await api.get<ListFeedResponse>('/feed', {
    params: { limit: params?.limit ?? 20, offset: params?.offset ?? 0 },
  });
  return data.posts ?? [];
}

export async function createPost(body: CreatePostBody): Promise<FeedPostAggregate> {
  const content = (body.content ?? '').trim() || 'Adjunto multimedia';
  const { data } = await api.post<{ success: boolean; post: FeedPostAggregate }>('/feed', {
    content,
    mediaUrl: body.mediaUrl ?? null,
    tags: body.tags ?? [],
    attachments: body.attachments ?? [],
  });
  return data.post;
}

export async function getPost(postId: string): Promise<FeedPostAggregate | null> {
  const { data } = await api.get<{ success: boolean; post: FeedPostAggregate | null }>(
    `/feed/${postId}`,
  );
  return data.post ?? null;
}

export async function updatePost(
  postId: string,
  body: { content?: string; mediaUrl?: string | null; tags?: string[] },
): Promise<FeedPostAggregate> {
  const { data } = await api.patch<{ success: boolean; post: FeedPostAggregate }>(
    `/feed/${postId}`,
    body,
  );
  return data.post;
}

export async function deletePost(postId: string): Promise<void> {
  await api.delete(`/feed/${postId}`);
}

export async function reactToPost(
  postId: string,
  reactionType: ReactionType,
): Promise<PostMetrics> {
  const { data } = await api.post<{ success: boolean; metrics: PostMetrics }>(
    `/feed/${postId}/reactions`,
    { reactionType },
  );
  return data.metrics;
}

export async function toggleSavePost(postId: string): Promise<PostMetrics> {
  const { data } = await api.post<{ success: boolean; metrics: PostMetrics }>(
    `/feed/${postId}/save`,
  );
  return data.metrics;
}

export async function sharePost(postId: string, message?: string): Promise<PostMetrics> {
  const { data } = await api.post<{ success: boolean; metrics: PostMetrics }>(
    `/feed/${postId}/share`,
    { message: message ?? undefined },
  );
  return data.metrics;
}

export async function reportPost(
  postId: string,
  reason: string,
  details?: string,
  commentId?: string,
): Promise<void> {
  await api.post(`/feed/${postId}/report`, {
    reason,
    details: details ?? undefined,
    commentId: commentId ?? undefined,
  });
}

export async function fetchComments(postId: string): Promise<FeedComment[]> {
  const { data } = await api.get<{ success: boolean; comments: FeedComment[] }>(
    `/feed/${postId}/comments`,
  );
  return data.comments ?? [];
}

export async function addComment(
  postId: string,
  content: string,
  attachmentUrl?: string | null,
): Promise<{
  comment: FeedComment;
  reactionCount: number;
  commentCount: number;
  shareCount: number;
  viewerReaction: ReactionType | null;
  isSaved: boolean;
}> {
  const { data } = await api.post<{
    success: boolean;
    comment: FeedComment;
    reactionCount: number;
    commentCount: number;
    shareCount: number;
    viewerReaction: ReactionType | null;
    isSaved: boolean;
  }>(`/feed/${postId}/comments`, {
    content: content.trim() || 'Adjunto multimedia',
    attachmentUrl: attachmentUrl ?? null,
  });
  return {
    comment: data.comment,
    reactionCount: data.reactionCount,
    commentCount: data.commentCount,
    shareCount: data.shareCount,
    viewerReaction: data.viewerReaction,
    isSaved: data.isSaved,
  };
}

export async function updateComment(
  postId: string,
  commentId: string,
  content: string,
): Promise<FeedComment> {
  const { data } = await api.patch<{ success: boolean; comment: FeedComment }>(
    `/feed/${postId}/comments/${commentId}`,
    { content },
  );
  return data.comment;
}

export async function deleteComment(
  postId: string,
  commentId: string,
): Promise<PostMetrics> {
  const res = await api.delete<{ success: boolean; metrics: PostMetrics }>(
    `/feed/${postId}/comments/${commentId}`,
  );
  return res.data.metrics;
}

/** Publicaciones guardadas por el usuario (para perfil). */
export async function fetchSavedPosts(limit?: number): Promise<FeedPostAggregate[]> {
  const { data } = await api.get<{ success: boolean; savedPosts: FeedPostAggregate[] }>('/feed/saved', {
    params: { limit: limit ?? 20 },
  });
  return data.savedPosts ?? [];
}

/** Publicaciones recientes del perfil del usuario (para perfil). */
export async function fetchProfilePosts(limit?: number): Promise<FeedPostAggregate[]> {
  const { data } = await api.get<{ success: boolean; posts: FeedPostAggregate[] }>('/profile/me/posts', {
    params: { limit: limit ?? 12 },
  });
  return data.posts ?? [];
}
