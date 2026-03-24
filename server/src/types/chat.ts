export interface Chat {
  id: string;
  name?: string | null;
  isGroup: boolean;
  createdBy: string;
  createdAt: Date;
}

export interface MessageReplyPreview {
  id: string;
  senderId: string;
  content: string;
  attachmentUrl?: string | null;
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  content: string;
  attachmentUrl?: string | null;
  sharedPostId?: string | null;
  replyToMessageId?: string | null;
  replyTo?: MessageReplyPreview | null;
  createdAt: Date;
}

export interface CreateChatInput {
  name?: string;
  isGroup: boolean;
  createdBy: string;
  memberIds: string[];
}

export interface CreateMessageInput {
  chatId: string;
  senderId: string;
  content: string;
  attachmentUrl?: string;
  sharedPostId?: string | null;
  replyToMessageId?: string | null;
}
