import {
  ArrowLeft,
  Bookmark,
  CornerDownRight,
  Eye,
  Flag,
  Heart,
  MessageCircle,
  Send,
  Share2,
  Trash2,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Avatar } from '../components/Avatar';
import { CoverImage } from '../components/CoverImage';
import { ReportModal } from '../components/ReportModal';
import { RichContent } from '../components/RichContent';
import type { BlogComment, BlogPost, UserProfile } from '../types';
import { formatCompactNumber, formatShortDate } from '../utils/blogLogic';

interface BlogDetailPageProps {
  post: BlogPost;
  comments: BlogComment[];
  currentUser: UserProfile | null;
  isLiked: boolean;
  isSaved: boolean;
  onBack: () => void;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onShare: (post: BlogPost) => void;
  onAddComment: (postId: string, body: string, parentId?: string) => Promise<void>;
  onDeleteComment: (postId: string, commentId: string) => Promise<void>;
  onSubmitReport: (post: BlogPost, reason: string, details: string) => Promise<void>;
  onRequireAuth: () => void;
}

export function BlogDetailPage({
  post,
  comments,
  currentUser,
  isLiked,
  isSaved,
  onBack,
  onToggleLike,
  onToggleSave,
  onShare,
  onAddComment,
  onDeleteComment,
  onSubmitReport,
  onRequireAuth,
}: BlogDetailPageProps) {
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState<BlogComment | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const postComments = useMemo(
    () =>
      comments
        .filter((c) => c.postId === post.id)
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    [comments, post.id],
  );

  const topLevelComments = useMemo(
    () => postComments.filter((c) => !c.parentId),
    [postComments],
  );

  const repliesByParent = useMemo(() => {
    const map = new Map<string, BlogComment[]>();
    for (const c of postComments) {
      if (!c.parentId) continue;
      const list = map.get(c.parentId) ?? [];
      list.push(c);
      map.set(c.parentId, list);
    }
    return map;
  }, [postComments]);

  const handleCommentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    if (!commentText.trim()) return;
    setSubmitting(true);
    try {
      await onAddComment(post.id, commentText, replyTo?.id);
      setCommentText('');
      setReplyTo(null);
    } finally {
      setSubmitting(false);
    }
  };

  const canDelete = (comment: BlogComment) =>
    Boolean(
      currentUser &&
        (currentUser.role === 'admin' || currentUser.uid === comment.authorId),
    );

  return (
    <article className="animate-fade-up mx-auto max-w-2xl pb-28">
      <div className="mb-5 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#ECEAE4] bg-white px-4 py-2 text-xs font-semibold text-[#1A1A1A] transition hover:bg-[#F2F0EB]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to feed
        </button>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-[#6B6B6B] border border-[#ECEAE4] tabular-nums">
          <Eye className="h-3.5 w-3.5" />
          {formatCompactNumber(post.views)} views
        </span>
      </div>

      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-[#E05A47]/10 px-3 py-1 font-semibold text-[#C94A38]">
            {post.category}
          </span>
          <span className="text-[#6B6B6B] tabular-nums">{post.readTime} min read</span>
          <span aria-hidden="true" className="text-[#D2CEC6]">·</span>
          <span className="text-[#6B6B6B]">{formatShortDate(post.createdAt)}</span>
        </div>

        <h1 className="font-serif text-3xl font-bold leading-tight text-[#1A1A1A] sm:text-4xl [text-wrap:balance]">
          {post.title}
        </h1>

        <p className="text-base leading-relaxed text-[#6B6B6B]">{post.excerpt}</p>

        <div className="flex items-center gap-3 pt-1">
          <Avatar name={post.authorName} src={post.authorAvatar} size="md" />
          <div>
            <p className="text-sm font-semibold text-[#1A1A1A]">{post.authorName}</p>
            <p className="text-xs text-[#6B6B6B]">Author</p>
          </div>
        </div>
      </header>

      <div className="my-7 overflow-hidden rounded-3xl border border-[#ECEAE4]">
        <CoverImage src={post.coverImage} alt={post.title} category={post.category} />
      </div>

      {/* Article body */}
      <div className="rounded-3xl border border-[#ECEAE4] bg-white px-5 py-7 sm:px-9 sm:py-10">
        <RichContent content={post.content} />

        {post.tags.length > 0 && (
          <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-[#ECEAE4] pt-6">
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-[#F9F8F6] px-3 py-1 text-xs font-medium text-[#6B6B6B]"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Engagement Bar */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#ECEAE4] bg-white px-3 py-2.5 sm:px-4">
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => onToggleLike(post.id)}
            aria-label={isLiked ? 'Unlike post' : 'Like post'}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition tabular-nums ${
              isLiked
                ? 'bg-[#E05A47]/12 text-[#E05A47]'
                : 'text-[#1A1A1A] hover:bg-[#F9F8F6]'
            }`}
          >
            <Heart className={`h-4 w-4 ${isLiked ? 'fill-[#E05A47]' : ''}`} />
            {formatCompactNumber(post.likesCount)}
          </button>

          <a
            href="#comments"
            onClick={(event) => {
              event.preventDefault();
              document.getElementById('comments')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-[#1A1A1A] transition hover:bg-[#F9F8F6] tabular-nums"
          >
            <MessageCircle className="h-4 w-4" />
            {formatCompactNumber(postComments.length)}
          </a>

          <button
            type="button"
            onClick={() => onToggleSave(post.id)}
            aria-label={isSaved ? 'Remove bookmark' : 'Save bookmark'}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition tabular-nums ${
              isSaved
                ? 'bg-[#1A1A1A] text-white'
                : 'text-[#1A1A1A] hover:bg-[#F9F8F6]'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-white' : ''}`} />
            {isSaved ? 'Saved' : 'Save'}
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onShare(post)}
            aria-label="Share article"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-[#6B6B6B] transition hover:bg-[#F9F8F6] hover:text-[#1A1A1A]"
          >
            <Share2 className="h-4 w-4" />
            <span className="hidden sm:inline">Share</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (!currentUser) {
                onRequireAuth();
                return;
              }
              setReportOpen(true);
            }}
            aria-label="Report article"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-[#6B6B6B] transition hover:bg-[#E05A47]/10 hover:text-[#C94A38]"
          >
            <Flag className="h-4 w-4" />
            <span className="hidden sm:inline">Report</span>
          </button>
        </div>
      </div>

      {/* Author Bio Card */}
      <section className="mt-5 flex items-start gap-4 rounded-2xl border border-[#ECEAE4] bg-white p-5">
        <Avatar name={post.authorName} src={post.authorAvatar} size="lg" />
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#C94A38]">Written by</p>
          <h2 className="mt-0.5 font-serif text-lg font-bold text-[#1A1A1A]">
            {post.authorName}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[#6B6B6B]">
            {post.authorBio || 'Contributing writer at The Farming Foundation.'}
          </p>
        </div>
      </section>

      {/* Nested Comments */}
      <section
        id="comments"
        className="mt-8 rounded-3xl border border-[#ECEAE4] bg-white p-5 sm:p-7"
      >
        <div className="mb-5 flex items-center justify-between gap-2">
          <h2 className="font-serif text-xl font-bold text-[#1A1A1A]">
            Conversation ({postComments.length})
          </h2>
        </div>

        <form onSubmit={handleCommentSubmit} className="mb-6 space-y-2.5">
          {replyTo && (
            <div className="flex items-center justify-between rounded-xl bg-[#F9F8F6] px-3 py-2 text-xs text-[#6B6B6B]">
              <span>
                Replying to <strong className="text-[#1A1A1A]">{replyTo.authorName}</strong>
              </span>
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                className="font-semibold text-[#E05A47]"
              >
                Cancel
              </button>
            </div>
          )}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <textarea
              rows={2}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              disabled={Boolean(currentUser?.isBanned)}
              placeholder={
                currentUser?.isBanned
                  ? 'Your account is suspended from commenting.'
                  : currentUser
                    ? 'Add a thoughtful response...'
                    : 'Sign in to join the conversation...'
              }
              aria-label="Write a comment"
              className="flex-1 resize-none rounded-2xl border border-[#ECEAE4] bg-[#F9F8F6] px-4 py-3 text-sm text-[#1A1A1A] placeholder:text-[#8E8A82] focus:border-[#E05A47] focus:bg-white focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={submitting || Boolean(currentUser?.isBanned)}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#1A1A1A] px-5 text-xs font-semibold text-white transition hover:bg-[#333333] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              Post
            </button>
          </div>
        </form>

        {topLevelComments.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#6B6B6B]">
            No comments yet. Share the first thought.
          </p>
        ) : (
          <div className="space-y-5">
            {topLevelComments.map((comment) => {
              const replies = repliesByParent.get(comment.id) ?? [];
              return (
                <div key={comment.id} className="space-y-3">
                  <div className="flex items-start gap-3">
                    <Avatar name={comment.authorName} src={comment.authorAvatar} size="sm" />
                    <div className="min-w-0 flex-1 rounded-2xl bg-[#F9F8F6] px-4 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-[#1A1A1A]">
                            {comment.authorName}
                          </span>
                          <span className="text-[11px] text-[#6B6B6B]">
                            {formatShortDate(comment.createdAt)}
                          </span>
                        </div>
                        {canDelete(comment) && (
                          <button
                            type="button"
                            onClick={() => onDeleteComment(post.id, comment.id)}
                            aria-label={`Delete comment by ${comment.authorName}`}
                            className="text-[#6B6B6B] transition hover:text-[#C94A38]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#262626]">
                        {comment.body}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          if (!currentUser) {
                            onRequireAuth();
                            return;
                          }
                          setReplyTo(comment);
                        }}
                        className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#6B6B6B] transition hover:text-[#E05A47]"
                      >
                        <CornerDownRight className="h-3 w-3" />
                        Reply
                      </button>
                    </div>
                  </div>

                  {replies.length > 0 && (
                    <div className="ml-8 space-y-2.5 border-l border-[#ECEAE4] pl-4 sm:ml-10">
                      {replies.map((reply) => (
                        <div key={reply.id} className="flex items-start gap-2.5">
                          <Avatar name={reply.authorName} src={reply.authorAvatar} size="xs" />
                          <div className="min-w-0 flex-1 rounded-2xl bg-[#F9F8F6] px-3.5 py-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-[#1A1A1A]">
                                  {reply.authorName}
                                </span>
                                <span className="text-[11px] text-[#6B6B6B]">
                                  {formatShortDate(reply.createdAt)}
                                </span>
                              </div>
                              {canDelete(reply) && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteComment(post.id, reply.id)}
                                  aria-label={`Delete reply by ${reply.authorName}`}
                                  className="text-[#6B6B6B] transition hover:text-[#C94A38]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                            <p className="mt-1 text-sm leading-relaxed text-[#262626]">
                              {reply.body}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ReportModal
        open={reportOpen}
        postTitle={post.title}
        onClose={() => setReportOpen(false)}
        onSubmit={(reason, details) => {
          void onSubmitReport(post, reason, details);
        }}
      />
    </article>
  );
}
