import {
  Bold,
  Heading1,
  Heading2,
  ImagePlus,
  Italic,
  List,
  ListOrdered,
  Quote,
  Save,
  Send,
  ShieldAlert,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { CoverImage } from '../components/CoverImage';
import { CustomDropdown } from '../components/CustomDropdown';
import {
  loadEditorDraft,
  saveEditorDraft,
  uploadCoverImage,
  deleteCloudinaryImage,
  type SavePostInput,
} from '../services/dataService';
import { CATEGORY_TOPICS, POST_CATEGORIES, TOPIC_SUBTOPICS, type BlogPost, type PostCategory, type UserProfile } from '../types';
import {
  estimateReadTime,
  parseTagsInput,
  suggestTagsAndSummary,
} from '../utils/blogLogic';

interface WritePageProps {
  currentUser: UserProfile | null;
  editPost?: BlogPost;
  onSavePost: (input: SavePostInput) => Promise<void>;
  onRequireAuth: () => void;
  onNotify: (message: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
  onDirtyChange: (dirty: boolean) => void;
}

export function WritePage({
  currentUser,
  editPost,
  onSavePost,
  onRequireAuth,
  onNotify,
  onDirtyChange,
}: WritePageProps) {
  const [title, setTitle] = useState(editPost?.title ?? '');
  const [excerpt, setExcerpt] = useState(editPost?.excerpt ?? '');
  const [content, setContent] = useState(editPost?.content ?? '');
  const [category, setCategory] = useState<PostCategory>(editPost?.category ?? 'Tech');
  const [categoryChosen, setCategoryChosen] = useState(Boolean(editPost));
  const [topic, setTopic] = useState(editPost?.topic ?? '');
  const [subTopic, setSubTopic] = useState(editPost?.subTopic ?? '');
  const [tags, setTags] = useState<string[]>(editPost?.tags ?? []);
  const [tagDraft, setTagDraft] = useState('');
  const [coverImage, setCoverImage] = useState(
    editPost?.coverImage ?? '',
  );
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [autosaveLabel, setAutosaveLabel] = useState('');
  const [activeFormats, setActiveFormats] = useState<Record<string, boolean>>({});

  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const updateToolbarState = () => {
      if (!editorRef.current || !editorRef.current.contains(document.getSelection()?.anchorNode ?? null)) return;
      const block = document.queryCommandValue('formatBlock').toLowerCase();
      const anchor = document.getSelection()?.anchorNode;
      const anchorElement = anchor instanceof Element ? anchor : anchor?.parentElement;
      const insideQuote = Boolean(anchorElement?.closest('blockquote'));
      setActiveFormats({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic') || insideQuote,
        ul: document.queryCommandState('insertUnorderedList'),
        ol: document.queryCommandState('insertOrderedList'),
        h1: block === 'h1',
        h2: block === 'h2',
        quote: block === 'blockquote',
      });
    };
    document.addEventListener('selectionchange', updateToolbarState);
    return () => document.removeEventListener('selectionchange', updateToolbarState);
  }, []);

  // Restore local draft when starting a fresh post
  useEffect(() => {
    if (editPost) return;
    const saved = loadEditorDraft();
    if (saved && (saved.title || saved.content)) {
      setTitle(saved.title);
      setExcerpt(saved.excerpt);
      setContent(saved.content);
      setCategory(saved.category);
      setTags(saved.tags);
      if (saved.coverImage) setCoverImage(saved.coverImage);
      setAutosaveLabel('Draft restored');
    }
  }, [editPost]);

  // Keep loaded drafts/edits in sync without resetting the caret on every keypress.
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== content) {
      editorRef.current.innerHTML = content;
    }
  }, [content, editPost?.id]);

  // Debounced autosave to localStorage
  useEffect(() => {
    if (editPost) return;
    if (title.trim() || content.trim() || excerpt.trim()) {
      saveEditorDraft({
        title,
        excerpt,
        content,
        category,
        tags,
        coverImage,
        updatedAt: new Date().toISOString(),
      });
      setAutosaveLabel('Saved locally');
    }
  }, [title, excerpt, content, category, tags, coverImage, editPost]);

  useLayoutEffect(() => {
    onDirtyChange(!editPost && Boolean(title.trim() || excerpt.trim() || content.trim()));
  }, [title, excerpt, content, editPost, onDirtyChange]);

  useEffect(() => {
    const saveBeforeClose = () => {
      if (editPost || (!title.trim() && !excerpt.trim() && !content.trim())) return;
      saveEditorDraft({
        title,
        excerpt,
        content,
        category,
        tags,
        coverImage,
        updatedAt: new Date().toISOString(),
      });
    };
    const warnBeforeClose = (event: BeforeUnloadEvent) => {
      if (!editPost && (title.trim() || excerpt.trim() || content.trim())) {
        saveBeforeClose();
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', warnBeforeClose);
    return () => window.removeEventListener('beforeunload', warnBeforeClose);
  }, [title, excerpt, content, category, tags, coverImage, editPost]);

  const readTime = useMemo(() => estimateReadTime(content), [content]);

  const applyFormat = (
    kind: 'bold' | 'italic' | 'h1' | 'h2' | 'quote' | 'ul' | 'ol' | 'code' | 'clear',
  ) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const command = kind === 'bold' ? 'bold' : kind === 'italic' ? 'italic' :
      kind === 'h1' ? 'formatBlock' : kind === 'h2' ? 'formatBlock' :
      kind === 'quote' ? 'formatBlock' : kind === 'ul' ? 'insertUnorderedList' :
      kind === 'ol' ? 'insertOrderedList' : kind === 'code' ? 'formatBlock' : 'removeFormat';
    if (command === 'formatBlock') {
      const isActive = Boolean(activeFormats[kind]);
      const value = isActive
        ? 'P'
        : kind === 'h1'
          ? 'H1'
          : kind === 'h2'
            ? 'H2'
            : kind === 'quote'
              ? 'BLOCKQUOTE'
              : 'P';
      document.execCommand(command, false, value);
    } else {
      document.execCommand(command, false);
    }
    setContent(el.innerHTML);
  };

  const handleAddTags = (raw: string) => {
    const parsed = parseTagsInput(raw);
    if (parsed.length === 0) return;
    setTags((prev) => Array.from(new Set([...prev, ...parsed])).slice(0, 8));
    setTagDraft('');
  };

  const handleSuggest = () => {
    if (!title.trim() && !content.trim()) {
      onNotify('Add a headline or a few sentences first so we can suggest tags.', 'info');
      return;
    }
    const result = suggestTagsAndSummary(title, content, category);
    setTags(result.tags);
    if (!excerpt.trim()) {
      setExcerpt(result.summary);
    } else {
      setExcerpt(result.summary);
    }
    onNotify('Suggested tags and a 2-sentence summary.', 'success');
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadCoverImage(file, currentUser?.uid ?? 'guest');
      if (coverImage && coverImage !== url) await deleteCloudinaryImage(coverImage).catch((error) => console.error('Old cover deletion failed:', error));
      setCoverImage(url);
      onNotify('Cover image updated.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAction = async (status: 'draft' | 'pending') => {
    if (status === 'pending') {
      if (title.trim().length < 5) {
        onNotify('Please add a complete blog title before submitting.', 'warning');
        return;
      }
      if (excerpt.trim().length < 20) {
        onNotify('Please add a short excerpt before submitting.', 'warning');
        return;
      }
      if (content.trim().length < 80) {
        onNotify('Please write a complete blog before submitting.', 'warning');
        return;
      }
    }
    if (!topic) {
      onNotify('Please choose a topic before saving your post.', 'warning');
      return;
    }
    if ((TOPIC_SUBTOPICS[topic] ?? []).length > 0 && !subTopic) {
      onNotify('Please choose a sub-topic before saving your post.', 'warning');
      return;
    }
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    if (currentUser.isBanned) {
      onNotify('Your account is currently suspended from posting.', 'error');
      return;
    }
    setSaving(true);
    // Clear the navigation guard before the parent navigates away after a
    // successful save. Restore it if the save fails.
    onDirtyChange(false);
    try {
      await onSavePost({
        editPostId: editPost?.id,
        title,
        excerpt,
        content,
        category,
        topic: topic || undefined,
        subTopic: subTopic || undefined,
        tags,
        coverImage,
        status,
      });
      if (!editPost) saveEditorDraft(null);
    } catch (err) {
      onDirtyChange(true);
      onNotify(err instanceof Error ? err.message : 'Could not save article.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="animate-fade-up mx-auto max-w-3xl space-y-5 pb-28"
      onInput={() => {
        if (!editPost) onDirtyChange(true);
      }}
      onChange={() => {
        if (!editPost) onDirtyChange(true);
      }}
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#1A1A1A]">
            {editPost ? 'Edit article' : 'Write a story'}
          </h1>
          <p className="mt-1 text-sm text-[#6B6B6B]">
            Articles are reviewed by an editor before appearing in the public feed.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs text-[#6B6B6B] tabular-nums">
          <span>{readTime} min read</span>
          {autosaveLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span>{autosaveLabel}</span>
            </>
          )}
        </div>
      </div>

      {currentUser?.isBanned && (
        <div className="flex items-start gap-3 rounded-2xl border border-[#E05A47]/30 bg-[#E05A47]/10 p-4 text-sm text-[#9E2A2B]">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Account suspended</p>
            <p className="mt-0.5 text-xs">
              You cannot save or submit new posts while your account is banned.
            </p>
          </div>
        </div>
      )}

      {!currentUser && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ECEAE4] bg-white px-5 py-3.5 text-sm">
          <span className="text-[#6B6B6B]">
            Draft locally anytime — sign in when you are ready to submit for review.
          </span>
          <button
            type="button"
            onClick={onRequireAuth}
            className="rounded-full bg-[#1A1A1A] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#333333]"
          >
            Sign In
          </button>
        </div>
      )}

      <div className="space-y-5 rounded-3xl border border-[#ECEAE4] bg-white p-5 sm:p-7">
        {/* Title */}
        <div>
          <label htmlFor="write-title" className="mb-1.5 block text-xs font-semibold text-[#1A1A1A]">
            Headline
          </label>
          <input
            id="write-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={160}
            placeholder="Write a clear, memorable headline..."
            className="w-full rounded-2xl border border-[#ECEAE4] bg-[#F9F8F6] px-4 py-3 font-serif text-xl font-bold text-[#1A1A1A] placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:text-[#8E8A82] focus:border-[#E05A47] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Category + AI Suggest row */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-end">
          <CustomDropdown
            id="write-category"
            label="Category"
            value={category}
            onChange={(v) => {
              setCategory(v as PostCategory);
              setCategoryChosen(true);
              setTopic('');
              setSubTopic('');
            }}
            searchable
            options={POST_CATEGORIES.map((c) => ({ value: c, label: c }))}
          />

          <CustomDropdown
            id="write-topic"
            label="Topic"
            value={topic || 'Select topic'}
            onChange={(value) => {
              if (!categoryChosen) {
                onNotify('Please select a category first.', 'warning');
                return;
              }
              setTopic(value === 'All' ? '' : value);
              setSubTopic('');
            }}
            placeholder={categoryChosen ? 'Select a topic' : 'Select category first'}
            options={['All', ...(CATEGORY_TOPICS[category] ?? [])].map((value) => ({ value, label: value }))}
          />

          <CustomDropdown
            id="write-subtopic"
            label="Sub-topic"
            value={subTopic || 'Select sub-topic'}
            onChange={(value) => {
              if (!categoryChosen) {
                onNotify('Please select a category first.', 'warning');
                return;
              }
              if (!topic) {
                onNotify('Please select a topic first.', 'warning');
                return;
              }
              setSubTopic(value === 'All' ? '' : value);
            }}
            options={['All', ...(TOPIC_SUBTOPICS[topic] ?? [])].map((value) => ({ value, label: value }))}
          />

          <button
            type="button"
            onClick={handleSuggest}
            className="inline-flex h-[46px] items-center justify-center gap-2 rounded-2xl border border-[#E05A47]/30 bg-[#E05A47]/8 px-4 text-xs font-semibold text-[#C94A38] transition hover:bg-[#E05A47]/15"
          >
            <Sparkles className="h-4 w-4" />
            AI Suggest Tags &amp; Summary
          </button>
        </div>

        {/* Excerpt */}
        <div>
          <label htmlFor="write-excerpt" className="mb-1.5 block text-xs font-semibold text-[#1A1A1A]">
            Short excerpt
          </label>
          <textarea
            id="write-excerpt"
            rows={2}
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            maxLength={360}
            placeholder="Summarize the core idea in one or two concise sentences..."
            className="w-full resize-none rounded-2xl border border-[#ECEAE4] bg-[#F9F8F6] px-4 py-3 text-sm text-[#1A1A1A] placeholder:text-[#8E8A82] focus:border-[#E05A47] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Tags */}
        <div>
          <label htmlFor="write-tags" className="mb-1.5 block text-xs font-semibold text-[#1A1A1A]">
            Tags
          </label>
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#ECEAE4] bg-[#F9F8F6] px-3 py-2 focus-within:border-[#E05A47] focus-within:bg-white">
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-[#1A1A1A] border border-[#ECEAE4]"
              >
                #{tag}
                <button
                  type="button"
                  onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                  aria-label={`Remove tag ${tag}`}
                  className="text-[#6B6B6B] hover:text-[#C94A38]"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
            <input
              id="write-tags"
              type="text"
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ',') {
                  e.preventDefault();
                  handleAddTags(tagDraft);
                }
              }}
              onBlur={() => handleAddTags(tagDraft)}
              placeholder={tags.length >= 8 ? 'Max 8 tags' : 'Type tag and press Enter...'}
              disabled={tags.length >= 8}
              className="min-w-[140px] flex-1 bg-transparent py-1 text-sm text-[#1A1A1A] placeholder:text-[#8E8A82] focus:outline-none"
            />
          </div>
        </div>

        {/* Cover image */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="write-cover-url"
              className="flex items-center gap-1.5 text-xs font-semibold text-[#1A1A1A]"
            >
              <ImagePlus className="h-4 w-4 text-[#6B6B6B]" />
              Cover image
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#ECEAE4] bg-[#F9F8F6] px-3.5 py-1.5 text-xs font-semibold text-[#1A1A1A] transition hover:bg-[#EFECE6]"
            >
              <Upload className="h-3.5 w-3.5" />
              {uploading ? 'Uploading...' : 'Upload file'}
            </button>
          </div>
          {coverImage && (
            <div className="overflow-hidden rounded-2xl border border-[#ECEAE4]">
              <CoverImage src={coverImage} alt="Article cover preview" category={category} />
            </div>
          )}
        </div>

        {/* Rich Text Editor */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#ECEAE4] bg-[#F9F8F6] p-1.5">
            <div className="flex flex-wrap items-center gap-0.5">
              {(
                [
                  ['bold', Bold, 'Bold'],
                  ['italic', Italic, 'Italic'],
                  ['h1', Heading1, 'Heading 1'],
                  ['h2', Heading2, 'Heading 2'],
                  ['quote', Quote, 'Blockquote'],
                  ['ul', List, 'Bullet List'],
                  ['ol', ListOrdered, 'Numbered List'],
                ] as const
              ).map(([kind, Icon, label]) => (
                <button
                  key={kind}
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyFormat(kind)}
                  title={label}
                  aria-label={label}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl transition hover:bg-white hover:text-[#E05A47] ${
                    activeFormats[kind]
                      ? 'bg-[#1A1A1A] text-white shadow-sm hover:bg-[#1A1A1A] hover:text-white'
                      : 'text-[#1A1A1A]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </button>
              ))}
            </div>

          </div>

          <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              onInput={(e) => setContent(e.currentTarget.innerHTML)}
              aria-label="Article body"
              className="tff-editor min-h-[280px] w-full overflow-y-auto rounded-2xl border border-[#ECEAE4] bg-[#F9F8F6] px-4 py-4 text-[#1A1A1A] empty:before:text-[#8E8A82] focus:border-[#E05A47] focus:bg-white focus:outline-none"
            />
        </div>

        {/* Submission actions */}
        <div className="flex flex-col-reverse gap-2.5 border-t border-[#ECEAE4] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            disabled={saving || Boolean(currentUser?.isBanned)}
            onClick={() => void handleAction('draft')}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-[#E5E2DB] bg-white px-5 py-3 text-sm font-semibold text-[#1A1A1A] transition hover:bg-[#F9F8F6] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            Save as Draft
          </button>

          <button
            type="button"
            disabled={saving || Boolean(currentUser?.isBanned)}
            onClick={() => void handleAction('pending')}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#E05A47] px-6 py-3 text-sm font-semibold text-white shadow-md shadow-[#E05A47]/25 transition hover:bg-[#C94A38] disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
              {editPost?.status === 'published' ? 'Submit Updated Article for Review' : 'Submit for Review'}
          </button>
        </div>
      </div>
    </div>
  );
}
