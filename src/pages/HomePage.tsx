import { Clock, Flame, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { BlogCard } from '../components/BlogCard';
import { ALL_CATEGORIES, CATEGORY_TOPICS, TOPIC_SUBTOPICS, type BlogPost, type PostCategory } from '../types';
import { filterAndSortPosts } from '../utils/blogLogic';

interface HomePageProps {
  posts: BlogPost[];
  likedPostIds: string[];
  savedPostIds: string[];
  exploreMode?: boolean;
  onOpenPost: (postId: string) => void;
  onNotify?: (message: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function HomePage({
  posts,
  likedPostIds,
  savedPostIds,
  exploreMode = false,
  onOpenPost,
  onNotify,
}: HomePageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<'All' | PostCategory>('All');
  const [topic, setTopic] = useState('All');
  const [subTopic, setSubTopic] = useState('All');
  const [sortBy, setSortBy] = useState<'trending' | 'latest'>('trending');

  const filteredPosts = useMemo(() => {
      const base = filterAndSortPosts(posts, {
        query: searchQuery,
        category,
        sortBy,
        onlyPublished: true,
      });
      return base.filter((post) =>
        (topic === 'All' || post.topic === topic) && (subTopic === 'All' || post.subTopic === subTopic),
      );
    }, [posts, searchQuery, category, topic, subTopic, sortBy]);

  const popularTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of posts) {
      if (p.status !== 'published') continue;
      for (const tag of p.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([tag]) => tag);
  }, [posts]);

  const showFeaturedHero =
    !exploreMode && !searchQuery.trim() && category === 'All' && filteredPosts.length > 0;
  const featuredPost = showFeaturedHero ? filteredPosts[0] : null;
  const gridPosts = showFeaturedHero ? filteredPosts.slice(1) : filteredPosts;

  return (
    <div className="animate-fade-up space-y-6 pb-28">
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="lg:hidden">
            <h1 className="font-serif text-3xl font-bold tracking-tight text-[#1A1A1A] sm:text-4xl [text-wrap:balance]">
              {exploreMode ? 'Explore essays' : 'Good stories, quietly told.'}
            </h1>
            <p className="mt-1.5 text-sm text-[#6B6B6B]">
              {exploreMode
                ? 'Search across topics, writers, and reader-saved favorites.'
                : 'Essays on design, thoughtful software, craft, and everyday life.'}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Sort articles"
            className="inline-flex shrink-0 self-start rounded-full border border-[#ECEAE4] bg-white p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={sortBy === 'trending'}
              onClick={() => setSortBy('trending')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                sortBy === 'trending'
                  ? 'bg-[#E05A47] text-white shadow-sm'
                  : 'text-[#6B6B6B] hover:text-[#1A1A1A]'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              Trending Now
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sortBy === 'latest'}
              onClick={() => setSortBy('latest')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                sortBy === 'latest'
                  ? 'bg-[#1A1A1A] text-white shadow-sm'
                  : 'text-[#6B6B6B] hover:text-[#1A1A1A]'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              Latest
            </button>
          </div>
        </div>

        {/* Live Search Bar */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6B6B]" />
          <input
            type="text"
            value={searchQuery}
            autoFocus={exploreMode}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search stories, tags, authors..."
            aria-label="Search articles"
            className="w-full rounded-full border border-[#ECEAE4] bg-white py-3 pl-11 pr-10 text-sm text-[#1A1A1A] placeholder:text-[#8E8A82] transition focus:border-[#E05A47] focus:outline-none focus:ring-4 focus:ring-[#E05A47]/10"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#6B6B6B] hover:bg-[#F9F8F6] hover:text-[#1A1A1A]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Category → topic → sub-topic filters */}
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B6B6B] lg:hidden">Categories</p>
        <div
          role="tablist"
          aria-label="Filter by category"
          className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 py-0.5 sm:mx-0 sm:px-0 lg:hidden"
        >
          {ALL_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => { setCategory(cat); setTopic('All'); setSubTopic('All'); }}
                className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold whitespace-nowrap transition ${
                  active
                    ? 'border-[#1A1A1A] bg-[#1A1A1A] text-white'
                    : 'border-[#ECEAE4] bg-white text-[#6B6B6B] hover:border-[#D5D0C7] hover:text-[#1A1A1A]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {category !== 'All' && (
          <div className="lg:hidden">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#6B6B6B]">Topics</p>
          <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {['All', ...(CATEGORY_TOPICS[category] ?? [])].map((item) => (
              <button key={item} type="button" onClick={() => { setTopic(item); setSubTopic('All'); }}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${topic === item ? 'border-[#1A1A1A] bg-[#1A1A1A] text-white' : 'border-[#ECEAE4] bg-white text-[#6B6B6B]'}`}>
                {item}
              </button>
            ))}
          </div>
          </div>
        )}
        {category !== 'All' && topic !== 'All' && (TOPIC_SUBTOPICS[topic] ?? []).length > 0 && (
          <div className="lg:hidden">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#6B6B6B]">Sub topics</p>
          <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {['All', ...(topic === 'All' ? [] : (TOPIC_SUBTOPICS[topic] ?? []))].map((item) => (
              <button key={item} type="button" onClick={() => {
                if (topic === 'All' && item !== 'All') {
                  onNotify?.('Please select a topic first.', 'warning');
                  return;
                }
                setSubTopic(item);
              }}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${subTopic === item ? 'border-[#1A1A1A] bg-[#1A1A1A] text-white' : 'border-[#ECEAE4] bg-white text-[#6B6B6B]'}`}>
                {item}
              </button>
            ))}
          </div>
          </div>
        )}

        {exploreMode && popularTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-semibold text-[#6B6B6B]">Popular topics:</span>
            {popularTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSearchQuery(tag)}
                className="rounded-full bg-[#F1EFEA] px-3 py-1 text-xs font-medium text-[#1A1A1A] transition hover:bg-[#E05A47]/15 hover:text-[#C94A38]"
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_230px] lg:items-start">
      <section>
      {filteredPosts.length === 0 ? (
        <div className="rounded-3xl border border-[#ECEAE4] bg-white px-6 py-14 text-center">
          <p className="font-serif text-lg font-bold text-[#1A1A1A]">No stories match yet</p>
          <p className="mt-1.5 text-sm text-[#6B6B6B]">
            Try clearing your search term or exploring another category.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCategory('All');
            }}
            className="mt-5 rounded-full bg-[#1A1A1A] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#333333]"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {featuredPost && (
            <BlogCard
              post={featuredPost}
              featured
              isLiked={likedPostIds.includes(featuredPost.id)}
              isSaved={savedPostIds.includes(featuredPost.id)}
              onOpen={onOpenPost}
            />
          )}

          {gridPosts.length > 0 && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-2">
              {gridPosts.map((post) => (
                <BlogCard
                  key={post.id}
                  post={post}
                  isLiked={likedPostIds.includes(post.id)}
                  isSaved={savedPostIds.includes(post.id)}
                  onOpen={onOpenPost}
                />
              ))}
            </div>
          )}
        </div>
      )}
      </section>
      <aside className="hidden space-y-4 lg:block lg:sticky lg:top-6">
        <div className="rounded-3xl border border-[#ECEAE4] bg-white p-5">
          <h2 className="font-serif text-lg font-bold text-[#1A1A1A]">Browse categories</h2>
          <div className="mt-4 space-y-1">
            {ALL_CATEGORIES.map((item) => (
              <button key={item} type="button" onClick={() => { setCategory(item); setTopic('All'); setSubTopic('All'); }} className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${category === item ? 'bg-[#E05A47]/10 text-[#C94A38]' : 'text-[#6B6B6B] hover:bg-[#F9F8F6] hover:text-[#1A1A1A]'}`}>
                {item}<span>{item === 'All' ? filteredPosts.length : posts.filter((post) => post.status === 'published' && post.category === item).length}</span>
              </button>
            ))}
          </div>
        </div>
        {category !== 'All' && (
          <div className="rounded-3xl border border-[#ECEAE4] bg-white p-5">
            <h2 className="font-serif text-lg font-bold text-[#1A1A1A]">Topics</h2>
            <div className="mt-4 space-y-1">
              {['All', ...(CATEGORY_TOPICS[category] ?? [])].map((item) => (
                <button key={item} type="button" onClick={() => { setTopic(item); setSubTopic('All'); }} className={`flex w-full rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${topic === item ? 'bg-[#E05A47]/10 text-[#C94A38]' : 'text-[#6B6B6B] hover:bg-[#F9F8F6] hover:text-[#1A1A1A]'}`}>
                  {item}
                </button>
              ))}
            </div>
          </div>
        )}
        {category !== 'All' && topic !== 'All' && (TOPIC_SUBTOPICS[topic] ?? []).length > 0 && (
          <div className="rounded-3xl border border-[#ECEAE4] bg-white p-5">
            <h2 className="font-serif text-lg font-bold text-[#1A1A1A]">Sub-topics</h2>
            <div className="mt-4 space-y-1">
              {['All', ...(TOPIC_SUBTOPICS[topic] ?? [])].map((item) => (
                <button key={item} type="button" onClick={() => setSubTopic(item)} className={`flex w-full rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${subTopic === item ? 'bg-[#E05A47]/10 text-[#C94A38]' : 'text-[#6B6B6B] hover:bg-[#F9F8F6] hover:text-[#1A1A1A]'}`}>
                  {item}
                </button>
              ))}
            </div>
          </div>
        )}
        {popularTags.length > 0 && <div className="rounded-3xl border border-[#ECEAE4] bg-white p-5"><h2 className="font-serif text-lg font-bold text-[#1A1A1A]">Popular topics</h2><div className="mt-4 flex flex-wrap gap-2">{popularTags.map((tag) => <button key={tag} type="button" onClick={() => setSearchQuery(tag)} className="rounded-full bg-[#F1EFEA] px-3 py-1 text-xs font-medium text-[#1A1A1A] hover:bg-[#E05A47]/15 hover:text-[#C94A38]">#{tag}</button>)}</div></div>}
      </aside>
      </div>
    </div>
  );
}
