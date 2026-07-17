export type Role = 'owner' | 'admin' | 'member' | 'viewer';

export interface Workspace {
  _id: string;
  name: string;
  slug: string;
  role: Role;
}

export interface SocialAccount {
  _id: string;
  provider: 'twitter' | 'instagram' | 'linkedin';
  handle: string;
  status: 'connected' | 'revoked';
}

export type TargetStatus = 'pending' | 'queued' | 'processing' | 'published' | 'failed';

export interface PostTarget {
  account: SocialAccount | string;
  status: TargetStatus;
  attempts: number;
  lastError: string | null;
  publishedAt: string | null;
}

export type PostStatus = 'draft' | 'scheduled' | 'publishing' | 'published' | 'failed';

export interface Post {
  _id: string;
  content: string;
  mediaUrl: string | null;
  targets: PostTarget[];
  scheduledFor: string;
  status: PostStatus;
  author: { _id: string; name: string } | string;
  createdAt: string;
}
