import type { BlogPost, ModerationReport, PostCategory } from '../types';

export interface TrendingMetrics {
  views: number;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  savesCount: number;
  createdAt?: string;
}

/**
 * Engagement ranking with a 72-hour half-life. The optional createdAt keeps
 * this helper backwards-compatible for callers that only need raw scoring.
 */
export function calculateTrendingScore(post: TrendingMetrics): number {
  const views = Math.max(0, Number(post.views) || 0);
  const likes = Math.max(0, Number(post.likesCount) || 0);
  const comments = Math.max(0, Number(post.commentsCount) || 0);
  const shares = Math.max(0, Number(post.sharesCount) || 0);
  const saves = Math.max(0, Number(post.savesCount) || 0);
  const engagement = views * 0.5 + likes * 4 + comments * 6 + shares * 5 + saves * 5;
  if (!post.createdAt) return views + likes * 4 + comments * 6 + shares * 5 + saves * 5;
  const ageHours = Math.max(0, (Date.now() - new Date(post.createdAt).getTime()) / 3600000);
  const decay = Number.isFinite(ageHours) ? Math.pow(0.5, ageHours / 72) : 1;
  return engagement * decay;
}

export function stripMarkup(text: string): string {
  return text
    .replace(/<[^>]*>/g, ' ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s+/gm, '')
    .replace(/^[-*]\s+/gm, '')
    .replace(/^\d+\.\s+/gm, '')
    .replace(/[`*_~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function estimateReadTime(content: string, wordsPerMinute = 210): number {
  const clean = stripMarkup(content);
  if (!clean) return 1;
  const words = clean.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / Math.max(80, wordsPerMinute)));
}

export function filterAndSortPosts(
  posts: BlogPost[],
  options: {
    query?: string;
    category?: 'All' | PostCategory;
    sortBy?: 'trending' | 'latest';
    onlyPublished?: boolean;
  },
): BlogPost[] {
  const { query = '', category = 'All', sortBy = 'trending', onlyPublished = true } = options;
  const q = query.trim().toLowerCase();

  const filtered = posts.filter((post) => {
    if (onlyPublished && post.status !== 'published') return false;
    if (category !== 'All' && post.category !== category) return false;
    if (!q) return true;

    const haystack = [
      post.title,
      post.excerpt,
      post.category,
      post.authorName,
      post.topic ?? '',
      post.subTopic ?? '',
      ...post.tags,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(q);
  });

  return [...filtered].sort((a, b) => {
    if (sortBy === 'trending') {
      const diff = calculateTrendingScore(b) - calculateTrendingScore(a);
      if (diff !== 0) return diff;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

const STOP_WORDS = new Set([
  'about', 'above', 'after', 'again', 'against', 'all', 'also', 'always', 'among',
  'and', 'another', 'any', 'are', 'around', 'because', 'been', 'before', 'being',
  'below', 'between', 'both', 'but', 'can', 'could', 'did', 'does', 'doing', 'done',
  'down', 'during', 'each', 'even', 'every', 'few', 'first', 'for', 'from', 'get',
  'good', 'great', 'had', 'has', 'have', 'having', 'her', 'here', 'hers', 'him',
  'his', 'how', 'into', 'its', 'just', 'keep', 'know', 'last', 'like', 'little',
  'long', 'look', 'made', 'make', 'many', 'may', 'might', 'more', 'most', 'much',
  'must', 'need', 'never', 'new', 'next', 'not', 'now', 'off', 'often', 'old',
  'once', 'one', 'only', 'other', 'our', 'out', 'over', 'own', 'part', 'people',
  'put', 'really', 'right', 'said', 'same', 'see', 'she', 'should', 'since', 'small',
  'some', 'still', 'such', 'take', 'than', 'that', 'the', 'their', 'them', 'then',
  'there', 'these', 'they', 'thing', 'things', 'think', 'this', 'those', 'through',
  'time', 'too', 'two', 'under', 'until', 'very', 'want', 'way', 'well', 'were',
  'what', 'when', 'where', 'which', 'while', 'who', 'why', 'will', 'with', 'without',
  'work', 'would', 'year', 'years', 'you', 'your',
]);

export function suggestTagsAndSummary(
  title: string,
  content: string,
  category?: PostCategory,
): { tags: string[]; summary: string } {
  const combined = `${title} ${title} ${stripMarkup(content)}`;
  const tokens = combined
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length >= 4 && !STOP_WORDS.has(word) && !/^\d+$/.test(word));

  const counts = new Map<string, number>();
  for (const token of tokens) {
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }

  const ranked = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([word]) => word);

  const tags: string[] = [];
  if (category) tags.push(category.toLowerCase());
  for (const word of ranked) {
    if (!tags.includes(word)) tags.push(word);
    if (tags.length >= 5) break;
  }

  // Build concise 2-sentence summary
  const plainBody = stripMarkup(content);
  const sentences = plainBody
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 24);

  let summary = '';
  if (sentences.length >= 2) {
    summary = `${sentences[0]} ${sentences[1]}`;
  } else if (sentences.length === 1) {
    summary = sentences[0];
  } else if (title.trim()) {
    summary = `An editorial perspective on ${title.trim().replace(/\.$/, '')}. Written for thoughtful readers seeking clarity and practical insight.`;
  }

  if (summary.length > 260) {
    summary = `${summary.slice(0, 257).trimEnd()}...`;
  }

  return { tags: tags.slice(0, 5), summary };
}

const SPAM_PATTERNS = [
  /buy now/i,
  /click here/i,
  /free crypto/i,
  /guaranteed (profit|income|returns)/i,
  /earn \$?\d+\s*(per|a)\s*(day|hour)/i,
  /limited time offer/i,
  /casino/i,
  /airdrop/i,
  /whatsapp\s*\+?\d/i,
];

export function analyzeModeration(post: Pick<BlogPost, 'title' | 'excerpt' | 'content'>): ModerationReport {
  const plain = stripMarkup(post.content);
  const combined = `${post.title}\n${post.excerpt}\n${plain}`;
  const reasons: string[] = [];

  if (post.title.trim().length < 5) {
    reasons.push('Headline is very short');
  }

  const wordCount = plain.split(/\s+/).filter(Boolean).length;
  if (wordCount < 25) {
    reasons.push(`Low body length (${wordCount} words)`);
  }

  const matchedSpam = SPAM_PATTERNS.some((rx) => rx.test(combined));
  if (matchedSpam) {
    reasons.push('Promotional or spam phrase detected');
  }

  const linkMatches = post.content.match(/https?:\/\//gi) ?? [];
  if (linkMatches.length >= 4) {
    reasons.push(`High external link density (${linkMatches.length} links)`);
  }

  const letters = post.title.replace(/[^a-zA-Z]/g, '');
  const upperCount = letters.replace(/[^A-Z]/g, '').length;
  if (letters.length >= 10 && upperCount / letters.length > 0.72) {
    reasons.push('Excessive uppercase characters in headline');
  }

  if (matchedSpam || wordCount < 10) {
    return { level: 'flagged', label: 'Needs attention', reasons };
  }
  if (reasons.length > 0) {
    return { level: 'review', label: 'Quick review', reasons };
  }
  return { level: 'clean', label: 'Looks clean', reasons: ['No spam or formatting issues detected'] };
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatCompactNumber(value: number): string {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}m`;
  if (value >= 1000) return `${(value / 1000).toFixed(1)}k`;
  return String(value);
}

export function parseTagsInput(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(',')
        .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
        .filter((t) => t.length >= 2 && t.length <= 24),
    ),
  ).slice(0, 8);
}

export function sanitizeImageUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/src/assets/')) return trimmed;
  if (trimmed.startsWith('data:image/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export interface RichBlock {
  type: 'h1' | 'h2' | 'blockquote' | 'ul' | 'ol' | 'p';
  lines: string[];
}

export function parseMarkdownBlocks(raw: string): RichBlock[] {
  const normalized = raw.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const blocks: RichBlock[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trimEnd();
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (trimmed.startsWith('# ')) {
      blocks.push({ type: 'h1', lines: [trimmed.slice(2).trim()] });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('## ')) {
      blocks.push({ type: 'h2', lines: [trimmed.slice(3).trim()] });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2).trim());
        i += 1;
      }
      blocks.push({ type: 'blockquote', lines: [quoteLines.join(' ')] });
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, '').trim());
        i += 1;
      }
      blocks.push({ type: 'ul', lines: items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, '').trim());
        i += 1;
      }
      blocks.push({ type: 'ol', lines: items });
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('# ') &&
      !lines[i].trim().startsWith('## ') &&
      !lines[i].trim().startsWith('> ') &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push({ type: 'p', lines: [paraLines.join(' ')] });
  }

  return blocks;
}

export function clearMarkdownFormatting(text: string): string {
  return text
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s+/gm, '')
    .replace(/^[-*]\s+/gm, '')
    .replace(/^\d+\.\s+/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`(.*?)`/g, '$1');
}

export function buildExcerptFallback(content: string, title: string): string {
  const plain = stripMarkup(content);
  if (plain.length >= 20) {
    return plain.length > 160 ? `${plain.slice(0, 157).trimEnd()}...` : plain;
  }
  return title.trim();
}
