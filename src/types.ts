export type UserRole = 'user' | 'admin';

export type PostStatus = 'draft' | 'pending' | 'published' | 'rejected';

export type PostCategory =
  | 'Tech'
  | 'Design'
  | 'Lifestyle'
  | 'Business'
  | 'Travel'
  | 'Personal'
  | 'News';

export const ALL_CATEGORIES: Array<'All' | PostCategory> = [
  'All',
  'Tech',
  'Design',
  'Lifestyle',
  'Business',
  'Travel',
  'Personal',
  'News',
];

export const POST_CATEGORIES: PostCategory[] = [
  'Tech',
  'Design',
  'Lifestyle',
  'Business',
  'Travel',
  'Personal',
  'News',
];

export const REPORT_REASONS = [
  'Spam or misleading promotion',
  'Plagiarism or uncredited work',
  'Harassment or hate speech',
  'Factual inaccuracy or misinformation',
  'Off-topic or low quality content',
  'Other concern',
] as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  bio: string;
  role: UserRole;
  isBanned: boolean;
  savedPostIds: string[];
  createdAt: string;
  updatedAt?: string;
}

export interface BlogPost {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  category: PostCategory;
  tags: string[];
  coverImage: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  authorBio: string;
  readTime: number;
  status: PostStatus;
  views: number;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  savesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface BlogComment {
  id: string;
  postId: string;
  parentId?: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  body: string;
  createdAt: string;
}

export type ReportStatus = 'open' | 'dismissed' | 'removed';

export interface PostReport {
  id: string;
  postId: string;
  postTitle: string;
  reporterId: string;
  reporterName: string;
  reason: string;
  details: string;
  status: ReportStatus;
  createdAt: string;
}

export type AppRoute =
  | { page: 'home' }
  | { page: 'explore' }
  | { page: 'write'; editPostId?: string }
  | { page: 'saved' }
  | { page: 'profile'; initialTab?: ProfileTab }
  | { page: 'detail'; postId: string }
  | { page: 'admin' };

export type ProfileTab = 'overview' | 'published' | 'pending' | 'drafts' | 'saved';

export type AdminTab = 'overview' | 'pending' | 'blogs' | 'users' | 'reports';

export interface ToastMessage {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

export interface ModerationReport {
  level: 'clean' | 'review' | 'flagged';
  label: string;
  reasons: string[];
}
