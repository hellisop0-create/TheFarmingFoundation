export type UserRole = 'user' | 'admin';

export type PostStatus = 'draft' | 'pending' | 'published' | 'rejected';

export type PostCategory =
  | 'Tech'
  | 'Design'
  | 'Lifestyle'
  | 'Business'
  | 'Travel'
  | 'Personal'
  | 'News'
  | 'Livestock';

export const ALL_CATEGORIES: Array<'All' | PostCategory> = [
  'All',
  'Tech',
  'Design',
  'Lifestyle',
  'Business',
  'Travel',
  'Personal',
  'News',
  'Livestock',
];

export const POST_CATEGORIES: PostCategory[] = [
  'Tech',
  'Design',
  'Lifestyle',
  'Business',
  'Travel',
  'Personal',
  'News',
  'Livestock',
];

export const CATEGORY_TOPICS: Record<PostCategory, string[]> = {
  Tech: ['Software', 'Hardware', 'AI'],
  Design: ['UI/UX', 'Craft', 'Typography'],
  Lifestyle: ['Habits', 'Wellness', 'Home'],
  Business: ['Strategy', 'Marketing', 'Finance'],
  Travel: ['Destinations', 'Culture', 'Guides'],
  Personal: ['Stories', 'Reflection', 'Growth'],
  News: ['Local', 'Industry', 'World'],
  Livestock: ['Management', 'Diseases', 'Breeds', 'Nutrition'],
};

export const TOPIC_SUBTOPICS: Record<string, string[]> = {
  Software: ['Web', 'Mobile', 'Productivity'],
  Hardware: ['Devices', 'Tools', 'Infrastructure'],
  AI: ['Automation', 'Models', 'Ethics'],
  'UI/UX': ['Research', 'Interfaces', 'Accessibility'],
  Craft: ['Materials', 'Process', 'Making'],
  Typography: ['Fonts', 'Layout', 'Branding'],
  Habits: ['Routines', 'Focus', 'Sleep'],
  Wellness: ['Fitness', 'Mindfulness', 'Nutrition'],
  Home: ['Decor', 'Gardening', 'Organization'],
  Strategy: ['Planning', 'Operations', 'Growth'],
  Marketing: ['Content', 'Social', 'Brand'],
  Finance: ['Budgeting', 'Investment', 'Reporting'],
  Destinations: ['Asia', 'Europe', 'Africa'],
  Culture: ['Food', 'History', 'People'],
  Guides: ['Planning', 'Packing', 'Tips'],
  Stories: ['Memoir', 'Family', 'Community'],
  Reflection: ['Lessons', 'Mindset', 'Journaling'],
  Growth: ['Career', 'Learning', 'Goals'],
  Local: ['Community', 'Events', 'People'],
  Industry: ['Trends', 'Reports', 'Analysis'],
  World: ['Politics', 'Climate', 'Economy'],
  Management: ['Housing', 'Breeding', 'Records'],
  Diseases: ['Prevention', 'Symptoms', 'Treatment'],
  Breeds: ['Cattle', 'Goats', 'Sheep'],
  Nutrition: ['Feed', 'Supplements', 'Pasture'],
};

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
  topic?: string;
  subTopic?: string;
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
