import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeModeration,
  calculateTrendingScore,
  clearMarkdownFormatting,
  estimateReadTime,
  filterAndSortPosts,
  parseMarkdownBlocks,
  parseTagsInput,
  sanitizeImageUrl,
  suggestTagsAndSummary,
} from './blogLogic';
import type { BlogPost } from '../types';

const makePost = (overrides: Partial<BlogPost> = {}): BlogPost => ({
  id: 'post-1',
  title: 'Calm Design Systems',
  excerpt: 'Building quiet interfaces that last.',
  content: 'Thoughtful software respects human attention and rewards clarity over constant noise. '.repeat(20),
  category: 'Design',
  tags: ['design', 'systems'],
  coverImage: '/src/assets/images/cover_design_craft_1798627686906.jpg',
  authorId: 'u1',
  authorName: 'Clara Bennett',
  authorAvatar: '',
  authorBio: 'Design writer',
  readTime: 4,
  status: 'published',
  views: 100,
  likesCount: 10,
  commentsCount: 5,
  sharesCount: 2,
  savesCount: 4,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
  ...overrides,
});

test('calculateTrendingScore uses exact weighted formula', () => {
  const score = calculateTrendingScore({
    views: 100,
    likesCount: 10,
    commentsCount: 5,
    sharesCount: 2,
    savesCount: 4,
  });
  // 100*1 + 10*4 + 5*6 + 2*5 + 4*5 = 100 + 40 + 30 + 10 + 20 = 200
  assert.equal(score, 200);
});

test('estimateReadTime returns at least 1 minute and scales with words', () => {
  assert.equal(estimateReadTime(''), 1);
  assert.equal(estimateReadTime('Short draft note.'), 1);
  const longText = new Array(650).fill('editorial').join(' ');
  assert.equal(estimateReadTime(longText), 4);
});

test('filterAndSortPosts filters by category, search query, and sorts trending vs latest', () => {
  const a = makePost({
    id: 'a',
    title: 'Kyoto Cedar Craft',
    category: 'Travel',
    tags: ['woodworking', 'japan'],
    authorName: 'Kenji Sato',
    views: 50,
    likesCount: 2,
    commentsCount: 1,
    sharesCount: 0,
    savesCount: 1,
    createdAt: '2026-12-10T10:00:00.000Z',
  });
  const b = makePost({
    id: 'b',
    title: 'Small Focused Software',
    category: 'Tech',
    tags: ['tools', 'focus'],
    authorName: 'Nadia Patel',
    views: 400,
    likesCount: 30,
    commentsCount: 10,
    sharesCount: 8,
    savesCount: 12,
    createdAt: '2026-12-02T10:00:00.000Z',
  });
  const draft = makePost({ id: 'd', status: 'draft', title: 'Hidden Draft' });

  const trending = filterAndSortPosts([a, b, draft], { sortBy: 'trending' });
  assert.deepEqual(trending.map((p) => p.id), ['b', 'a']);

  const latest = filterAndSortPosts([a, b, draft], { sortBy: 'latest' });
  assert.deepEqual(latest.map((p) => p.id), ['a', 'b']);

  const byTag = filterAndSortPosts([a, b], { query: 'woodworking' });
  assert.deepEqual(byTag.map((p) => p.id), ['a']);

  const byAuthor = filterAndSortPosts([a, b], { query: 'nadia' });
  assert.deepEqual(byAuthor.map((p) => p.id), ['b']);

  const byCategory = filterAndSortPosts([a, b], { category: 'Travel' });
  assert.deepEqual(byCategory.map((p) => p.id), ['a']);
});

test('suggestTagsAndSummary returns 3-5 tags and a concise summary', () => {
  const result = suggestTagsAndSummary(
    'Quiet Typography for Reading Apps',
    'Reading apps succeed when typography breathes naturally across mobile screens. Serif headlines create warmth and structure without competing for attention. Generous margins invite slower reading and deeper recall.',
    'Design',
  );
  assert.ok(result.tags.length >= 3 && result.tags.length <= 5);
  assert.ok(result.tags.includes('design'));
  assert.ok(result.summary.length > 40);
});

test('analyzeModeration flags spam and low word count while approving clean essays', () => {
  const clean = analyzeModeration(makePost());
  assert.equal(clean.level, 'clean');

  const spam = analyzeModeration({
    title: 'FREE CRYPTO AIRDROP CLICK HERE NOW',
    excerpt: 'Buy now guaranteed profit',
    content: 'Click here https://a.com https://b.com https://c.com https://d.com free crypto!',
  });
  assert.equal(spam.level, 'flagged');

  const shortPost = analyzeModeration({
    title: 'Quick Thought',
    excerpt: 'Short note',
    content: 'Just testing something quick today.',
  });
  assert.equal(shortPost.level, 'flagged');
});

test('sanitizeImageUrl allows safe paths and rejects javascript: URLs', () => {
  assert.equal(sanitizeImageUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeImageUrl('https://example.com/photo.jpg'), 'https://example.com/photo.jpg');
  assert.equal(
    sanitizeImageUrl('/src/assets/images/cover_design_craft_1798627686906.jpg'),
    '/src/assets/images/cover_design_craft_1798627686906.jpg',
  );
});

test('parseMarkdownBlocks structures headings, quotes, lists, and clears formatting', () => {
  const raw = '# Title\n\n## Sub\n\n> A quiet quote\n\n- One\n- Two\n\n1. First\n2. Second\n\nPlain **bold** text.';
  const blocks = parseMarkdownBlocks(raw);
  assert.deepEqual(
    blocks.map((b) => b.type),
    ['h1', 'h2', 'blockquote', 'ul', 'ol', 'p'],
  );
  assert.equal(clearMarkdownFormatting('## Hello **World** and `code`'), 'Hello World and code');
  assert.deepEqual(parseTagsInput('Design, #typography, design, AI'), ['design', 'typography', 'ai']);
});
