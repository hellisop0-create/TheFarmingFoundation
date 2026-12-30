import { Bookmark, Eye, Heart, MessageCircle } from 'lucide-react';
import type { BlogPost } from '../types';
import { formatCompactNumber, formatShortDate } from '../utils/blogLogic';
import { Avatar } from './Avatar';
import { CoverImage } from './CoverImage';

interface BlogCardProps {
  post: BlogPost;
  isLiked?: boolean;
  isSaved?: boolean;
  featured?: boolean;
  onOpen: (postId: string) => void;
}

export function BlogCard({
  post,
  isLiked = false,
  isSaved = false,
  featured = false,
  onOpen,
}: BlogCardProps) {
  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-2xl border border-[#ECEAE4] bg-white transition duration-200 hover:border-[#DED9CE] hover:shadow-md hover:shadow-black/[0.04] ${
        featured ? 'md:grid md:grid-cols-12 md:items-stretch' : 'h-full'
      }`}
    >
      <button
        type="button"
        onClick={() => onOpen(post.id)}
        aria-label={`Read ${post.title}`}
        className={`block w-full overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#E05A47] ${
          featured ? 'md:col-span-7 md:h-full' : ''
        }`}
      >
        <CoverImage
          src={post.coverImage}
          alt={post.title}
          category={post.category}
          aspectClass={featured ? 'aspect-video md:aspect-auto md:h-full' : 'aspect-video'}
        />
      </button>

      <div
        className={`flex flex-1 flex-col p-5 ${
          featured ? 'md:col-span-5 md:justify-between md:p-7' : ''
        }`}
      >
        <div>
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-full bg-[#E05A47]/10 px-2.5 py-0.5 text-xs font-semibold text-[#C94A38]">
              {post.category}
            </span>
            <span className="text-xs text-[#6B6B6B] tabular-nums">
              {post.readTime} min read
            </span>
          </div>

          <button
            type="button"
            onClick={() => onOpen(post.id)}
            className="block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E05A47]"
          >
            <h2
              className={`font-serif font-bold leading-snug text-[#1A1A1A] transition-colors group-hover:text-[#C94A38] [text-wrap:balance] ${
                featured ? 'text-xl sm:text-2xl' : 'text-lg'
              }`}
            >
              {post.title}
            </h2>
          </button>

          <p
            className={`mt-2.5 text-sm leading-relaxed text-[#6B6B6B] ${
              featured ? 'line-clamp-3' : 'line-clamp-2'
            }`}
          >
            {post.excerpt}
          </p>
        </div>

        <div className="mt-5 border-t border-[#ECEAE4]/80 pt-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <Avatar name={post.authorName} src={post.authorAvatar} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#1A1A1A]">
                  {post.authorName}
                </p>
                <p className="truncate text-[11px] text-[#6B6B6B]">
                  {formatShortDate(post.createdAt)}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3 text-xs text-[#6B6B6B] tabular-nums">
              <span
                className={`inline-flex items-center gap-1 ${
                  isLiked ? 'font-semibold text-[#E05A47]' : ''
                }`}
                title="Likes"
              >
                <Heart
                  className={`h-3.5 w-3.5 ${isLiked ? 'fill-[#E05A47] text-[#E05A47]' : ''}`}
                />
                {formatCompactNumber(post.likesCount)}
              </span>
              <span className="inline-flex items-center gap-1" title="Comments">
                <MessageCircle className="h-3.5 w-3.5" />
                {formatCompactNumber(post.commentsCount)}
              </span>
              <span
                className={`hidden items-center gap-1 sm:inline-flex ${
                  isSaved ? 'font-semibold text-[#1A1A1A]' : ''
                }`}
                title="Saves"
              >
                <Bookmark
                  className={`h-3.5 w-3.5 ${isSaved ? 'fill-[#1A1A1A] text-[#1A1A1A]' : ''}`}
                />
                {formatCompactNumber(post.savesCount)}
              </span>
              <span className="inline-flex items-center gap-1" title="Views">
                <Eye className="h-3.5 w-3.5" />
                {formatCompactNumber(post.views)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
