import {
  Bookmark,
  Clock,
  Edit3,
  Eye,
  FileText,
  Heart,
  MessageCircle,
  Share2,
  LogOut,
  PenLine,
  Send,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { createPortal } from 'react-dom';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Avatar } from '../components/Avatar';
import { BlogCard } from '../components/BlogCard';
import { CoverImage } from '../components/CoverImage';
import type { BlogComment, BlogPost, ProfileTab, UserProfile } from '../types';
import { formatCompactNumber, formatShortDate } from '../utils/blogLogic';

interface ProfilePageProps {
  currentUser: UserProfile | null;
  posts: BlogPost[];
  comments: BlogComment[];
  likedPostIds: string[];
  initialTab?: ProfileTab;
  onOpenPost: (postId: string) => void;
  onEditPost: (postId: string) => void;
  onDeletePost: (postId: string) => void;
  onDeleteComment: (postId: string, commentId: string) => Promise<void>;
  onSubmitDraft: (post: BlogPost) => void;
  onUpdateProfile: (patch: { displayName: string; bio: string; photoURL: string }) => Promise<void>;
  onSignOut: () => void;
  onRequireAuth: () => void;
  onGoWrite: () => void;
}

export function ProfilePage({
  currentUser,
  posts,
  comments,
  likedPostIds,
  initialTab = 'overview',
  onOpenPost,
  onEditPost,
  onDeletePost,
  onDeleteComment,
  onSubmitDraft,
  onUpdateProfile,
  onSignOut,
  onRequireAuth,
  onGoWrite,
}: ProfilePageProps) {
  const [tab, setTab] = useState<ProfileTab>(initialTab);
  const [editOpen, setEditOpen] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [bioInput, setBioInput] = useState('');
  const [avatarInput, setAvatarInput] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (editOpen && currentUser) {
      setNameInput(currentUser.displayName);
      setBioInput(currentUser.bio);
      setAvatarInput(currentUser.photoURL);
    }
  }, [editOpen, currentUser]);

  useEffect(() => {
    if (!editOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [editOpen]);

  const myPosts = useMemo(
    () => (currentUser ? posts.filter((p) => p.authorId === currentUser.uid) : []),
    [posts, currentUser],
  );
  const publishedPosts = useMemo(
    () => myPosts.filter((p) => p.status === 'published'),
    [myPosts],
  );
  const pendingPosts = useMemo(
    () => myPosts.filter((p) => p.status === 'pending'),
    [myPosts],
  );
  const draftPosts = useMemo(
    () => myPosts.filter((p) => p.status === 'draft'),
    [myPosts],
  );
  const savedPosts = useMemo(() => {
    if (!currentUser) return [];
    const set = new Set(currentUser.savedPostIds || []);
    return posts.filter((p) => set.has(p.id) && p.status === 'published');
  }, [posts, currentUser]);

  const stats = useMemo(() => {
    const likes = publishedPosts.reduce((sum, p) => sum + (p.likesCount || 0), 0);
    const views = publishedPosts.reduce((sum, p) => sum + (p.views || 0), 0);
    return { published: publishedPosts.length, likes, views };
  }, [publishedPosts]);

  if (!currentUser) {
    return (
      <div className="animate-fade-up mx-auto max-w-md py-16 pb-28 text-center">
        <div className="rounded-3xl border border-[#ECEAE4] bg-white p-8">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#E05A47]/10 text-[#E05A47]">
            <PenLine className="h-6 w-6" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-[#1A1A1A]">
            Your reading desk
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#6B6B6B]">
            Sign in to manage your published stories, pending reviews, drafts, and bookmarked essays.
          </p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="mt-6 w-full rounded-full bg-[#1A1A1A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#333333]"
          >
            Sign In or Create Account
          </button>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: ProfileTab; label: string; count?: number }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'published', label: 'Published', count: publishedPosts.length },
    { id: 'pending', label: 'Pending', count: pendingPosts.length },
    { id: 'drafts', label: 'Drafts', count: draftPosts.length },
    { id: 'saved', label: 'Saved', count: savedPosts.length },
  ];

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await onUpdateProfile({
        displayName: nameInput,
        bio: bioInput,
        photoURL: avatarInput,
      });
      setEditOpen(false);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    if (file.size > 5 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAvatarInput(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="animate-fade-up mx-auto max-w-4xl space-y-6 pb-28">
      {currentUser.isBanned && (
        <div className="flex items-start gap-3 rounded-2xl border border-[#E05A47]/40 bg-[#E05A47]/10 p-4 text-sm text-[#9E2A2B]">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Account suspended</p>
            <p className="mt-0.5 text-xs">
              An administrator has restricted your account from posting, commenting, or editing drafts.
            </p>
          </div>
        </div>
      )}

      {/* User Header */}
      <section className="rounded-3xl border border-[#ECEAE4] bg-white p-6 sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <Avatar name={currentUser.displayName} src={currentUser.photoURL} size="xl" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif text-2xl font-bold text-[#1A1A1A]">
                  {currentUser.displayName}
                </h1>
                {currentUser.role === 'admin' && (
                  <span className="rounded-full bg-[#1A1A1A] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    Admin
                  </span>
                )}
              </div>
              <p className="mt-1 max-w-lg text-sm leading-relaxed text-[#6B6B6B]">
                {currentUser.bio || 'No bio added yet.'}
              </p>
              <p className="mt-2 text-xs text-[#6B6B6B]">
                Joined {formatShortDate(currentUser.createdAt)}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E2DB] bg-white px-4 py-2 text-xs font-semibold text-[#1A1A1A] transition hover:bg-[#F9F8F6]"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Profile
            </button>
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sign out"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#ECEAE4] px-3.5 py-2 text-xs font-semibold text-[#6B6B6B] transition hover:bg-[#F9F8F6] hover:text-[#1A1A1A]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </section>

      {/* Horizontal Tabs */}
      <div
        role="tablist"
        aria-label="Profile sections"
        className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0"
      >
        {tabs.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold whitespace-nowrap transition tabular-nums ${
                active
                  ? 'border-[#1A1A1A] bg-[#1A1A1A] text-white'
                  : 'border-[#ECEAE4] bg-white text-[#6B6B6B] hover:text-[#1A1A1A]'
              }`}
            >
              {item.label}
              {typeof item.count === 'number' && (
                <span className={`ml-1.5 ${active ? 'text-white/80' : 'text-[#9A958C]'}`}>
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#ECEAE4] bg-white p-5">
              <div className="flex items-center gap-2 text-xs font-medium text-[#6B6B6B]">
                <FileText className="h-4 w-4 text-[#E05A47]" />
                Published stories
              </div>
              <p className="mt-2 font-serif text-3xl font-bold text-[#1A1A1A] tabular-nums">
                {stats.published}
              </p>
            </div>
            <div className="rounded-2xl border border-[#ECEAE4] bg-white p-5">
              <div className="flex items-center gap-2 text-xs font-medium text-[#6B6B6B]">
                <Heart className="h-4 w-4 text-[#E05A47]" />
                Likes received
              </div>
              <p className="mt-2 font-serif text-3xl font-bold text-[#1A1A1A] tabular-nums">
                {formatCompactNumber(stats.likes)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#ECEAE4] bg-white p-5">
              <div className="flex items-center gap-2 text-xs font-medium text-[#6B6B6B]">
                <Eye className="h-4 w-4 text-[#E05A47]" />
                Total views
              </div>
              <p className="mt-2 font-serif text-3xl font-bold text-[#1A1A1A] tabular-nums">
                {formatCompactNumber(stats.views)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#ECEAE4] bg-white p-6">
            <div>
              <h2 className="font-serif text-lg font-bold text-[#1A1A1A]">
                Ready for your next essay?
              </h2>
              <p className="mt-1 text-sm text-[#6B6B6B]">
                You have {draftPosts.length} draft{draftPosts.length === 1 ? '' : 's'} and{' '}
                {pendingPosts.length} submission{pendingPosts.length === 1 ? '' : 's'} waiting for review.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoWrite}
              className="rounded-full bg-[#E05A47] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#C94A38]"
            >
              Write new story
            </button>
          </div>
        </div>
      )}

      {tab === 'published' && (
        <div className="space-y-4">
          {publishedPosts.length === 0 ? (
            <EmptyTabState
              icon={FileText}
              title="No published stories yet"
              description="Once an editor approves your submitted post, it will appear live here."
              actionLabel="Write a story"
              onAction={onGoWrite}
            />
          ) : (
            publishedPosts.map((post) => (
              <ManagePostRow
                key={post.id}
                post={post}
                badge="Published"
                badgeStyle="bg-[#1A1A1A]/8 text-[#1A1A1A]"
                onOpen={() => onOpenPost(post.id)}
                onEdit={() => onEditPost(post.id)}
                onDelete={() => onDeletePost(post.id)}
                comments={comments.filter((comment) => comment.postId === post.id)}
                onDeleteComment={onDeleteComment}
              />
            ))
          )}
        </div>
      )}

      {tab === 'pending' && (
        <div className="space-y-4">
          {pendingPosts.length === 0 ? (
            <EmptyTabState
              icon={Clock}
              title="Nothing waiting for review"
              description="Submit a draft to send it to the editorial review queue."
            />
          ) : (
            pendingPosts.map((post) => (
              <ManagePostRow
                key={post.id}
                post={post}
                badge="Pending Review"
                badgeStyle="bg-[#E05A47]/12 text-[#C94A38]"
                onEdit={() => onEditPost(post.id)}
                onDelete={() => onDeletePost(post.id)}
              />
            ))
          )}
        </div>
      )}

      {tab === 'drafts' && (
        <div className="space-y-4">
          {currentUser.isBanned ? (
            <EmptyTabState
              icon={ShieldAlert}
              title="Drafts are locked"
              description="Suspended accounts cannot access or submit drafts."
            />
          ) : draftPosts.length === 0 ? (
            <EmptyTabState
              icon={PenLine}
              title="No saved drafts"
              description="Start writing and save unfinished pieces here whenever you pause."
              actionLabel="Start a draft"
              onAction={onGoWrite}
            />
          ) : (
            draftPosts.map((post) => (
              <ManagePostRow
                key={post.id}
                post={post}
                badge="Draft"
                badgeStyle="bg-[#ECEAE4] text-[#4A4640]"
                onEdit={() => onEditPost(post.id)}
                onDelete={() => onDeletePost(post.id)}
                primaryActionLabel="Edit & Submit"
                onPrimaryAction={() => onSubmitDraft(post)}
              />
            ))
          )}
        </div>
      )}

      {tab === 'saved' && (
        <div>
          {savedPosts.length === 0 ? (
            <EmptyTabState
              icon={Bookmark}
              title="No bookmarked stories"
              description="Tap Save on any article to collect thoughtful reads here."
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {savedPosts.map((post) => (
                <BlogCard
                  key={post.id}
                  post={post}
                  isLiked={likedPostIds.includes(post.id)}
                  isSaved
                  onOpen={onOpenPost}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Edit Profile Modal */}
      {editOpen && createPortal(
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center overflow-hidden bg-transparent p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-profile-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditOpen(false);
          }}
        >
          <div className="animate-modal-in my-auto max-h-[calc(100vh-2rem)] w-full max-w-md overflow-y-auto rounded-3xl border border-[#ECEAE4] bg-white p-6 shadow-2xl shadow-black/15">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="edit-profile-title" className="font-serif text-xl font-bold text-[#1A1A1A]">
                Edit profile
              </h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="Close edit profile modal"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#6B6B6B] hover:bg-[#F9F8F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label
                  htmlFor="profile-name"
                  className="mb-1 block text-xs font-semibold text-[#1A1A1A]"
                >
                  Display name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  maxLength={80}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full rounded-2xl border border-[#ECEAE4] bg-[#F9F8F6] px-4 py-2.5 text-sm text-[#1A1A1A] focus:border-[#E05A47] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-bio"
                  className="mb-1 block text-xs font-semibold text-[#1A1A1A]"
                >
                  Short bio
                </label>
                <textarea
                  id="profile-bio"
                  rows={3}
                  maxLength={320}
                  value={bioInput}
                  onChange={(e) => setBioInput(e.target.value)}
                  className="w-full resize-none rounded-2xl border border-[#ECEAE4] bg-[#F9F8F6] px-4 py-2.5 text-sm text-[#1A1A1A] focus:border-[#E05A47] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-avatar-file"
                  className="mb-1 block text-xs font-semibold text-[#1A1A1A]"
                >
                  Choose avatar (optional)
                </label>
                <div className="flex items-center gap-3 rounded-2xl border border-[#ECEAE4] bg-[#F9F8F6] p-2.5">
                  <Avatar name={nameInput || currentUser.displayName} src={avatarInput} size="sm" />
                  <label
                    htmlFor="profile-avatar-file"
                    className="cursor-pointer rounded-full bg-[#1A1A1A] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#333333]"
                  >
                    Select from device
                  </label>
                  <input
                    id="profile-avatar-file"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="sr-only"
                    onChange={(e) => handleAvatarFile(e.target.files?.[0])}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-[#6B6B6B]">PNG, JPG, WEBP or GIF · max 5 MB</p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="rounded-full px-4 py-2 text-xs font-semibold text-[#6B6B6B] hover:bg-[#F9F8F6]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="rounded-full bg-[#1A1A1A] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#333333] disabled:opacity-60"
                >
                  {savingProfile ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}

function EmptyTabState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: typeof FileText;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-3xl border border-[#ECEAE4] bg-white px-6 py-12 text-center">
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#F9F8F6] text-[#6B6B6B]">
        <Icon className="h-5 w-5" />
      </div>
      <p className="font-serif text-base font-bold text-[#1A1A1A]">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-[#6B6B6B]">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 rounded-full bg-[#1A1A1A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#333333]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

function ManagePostRow({
  post,
  comments = [],
  onDeleteComment,
  badge,
  badgeStyle,
  onOpen,
  onEdit,
  onDelete,
  primaryActionLabel,
  onPrimaryAction,
}: {
  post: BlogPost;
  comments?: BlogComment[];
  onDeleteComment?: (postId: string, commentId: string) => Promise<void>;
  badge: string;
  badgeStyle: string;
  onOpen?: () => void;
  onEdit: () => void;
  onDelete: () => void;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
}) {
  const [showComments, setShowComments] = useState(false);
  return (
    <div className="rounded-2xl border border-[#ECEAE4] bg-white p-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="w-full shrink-0 overflow-hidden rounded-xl sm:w-36">
        <CoverImage src={post.coverImage} alt={post.title} category={post.category} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badgeStyle}`}>
            {badge}
          </span>
          <span className="text-xs text-[#6B6B6B]">{post.category}</span>
          <span aria-hidden="true" className="text-[#D2CEC6]">·</span>
          <span className="text-xs text-[#6B6B6B]">{formatShortDate(post.updatedAt)}</span>
        </div>
        {onOpen ? (
          <button
            type="button"
            onClick={onOpen}
            className="text-left font-serif text-base font-bold text-[#1A1A1A] hover:text-[#C94A38]"
          >
            {post.title}
          </button>
        ) : (
          <h3 className="font-serif text-base font-bold text-[#1A1A1A]">{post.title}</h3>
        )}
        <p className="mt-1 line-clamp-1 text-xs text-[#6B6B6B]">{post.excerpt}</p>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] font-medium text-[#6B6B6B]">
          <span className="inline-flex items-center gap-1"><Heart className="h-3.5 w-3.5 text-[#E05A47]" />{formatCompactNumber(post.likesCount || 0)} likes</span>
          <span className="inline-flex items-center gap-1"><MessageCircle className="h-3.5 w-3.5" />{comments.length} comments</span>
          <span className="inline-flex items-center gap-1"><Share2 className="h-3.5 w-3.5" />{formatCompactNumber(post.sharesCount || 0)} shares</span>
          <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" />{formatCompactNumber(post.views || 0)} views</span>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {primaryActionLabel && onPrimaryAction && (
          <button
            type="button"
            onClick={onPrimaryAction}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#E05A47] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#C94A38]"
          >
            <Send className="h-3.5 w-3.5" />
            {primaryActionLabel}
          </button>
        )}
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-1 rounded-full border border-[#ECEAE4] px-3 py-2 text-xs font-semibold text-[#1A1A1A] hover:bg-[#F9F8F6]"
        >
          <Edit3 className="h-3.5 w-3.5" />
          Edit
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete ${post.title}`}
          className="inline-flex items-center justify-center rounded-full border border-[#ECEAE4] p-2 text-[#6B6B6B] hover:bg-[#E05A47]/10 hover:text-[#C94A38]"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      </div>
      {onDeleteComment && comments.length > 0 && (
        <div className="mt-3 border-t border-[#ECEAE4] pt-3">
          <button type="button" onClick={() => setShowComments((value) => !value)} className="text-xs font-semibold text-[#1A1A1A] hover:text-[#C94A38]">
            {showComments ? 'Hide comments' : 'Manage comments'}
          </button>
          {showComments && (
            <div className="mt-3 space-y-2">
              {comments.map((comment) => (
                <div key={comment.id} className="flex items-start justify-between gap-3 rounded-xl bg-[#F9F8F6] px-3 py-2.5">
                  <div className="min-w-0"><p className="text-xs font-semibold text-[#1A1A1A]">{comment.authorName}</p><p className="mt-0.5 text-xs text-[#6B6B6B]">{comment.body}</p></div>
                  <button type="button" onClick={() => void onDeleteComment(post.id, comment.id)} aria-label="Delete comment" className="shrink-0 text-[#6B6B6B] hover:text-[#C94A38]"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
