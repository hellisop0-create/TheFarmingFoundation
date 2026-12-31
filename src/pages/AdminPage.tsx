import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  CheckCircle2,
  Eye,
  Flag,
  LayoutDashboard,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Avatar } from '../components/Avatar';
import { CoverImage } from '../components/CoverImage';
import { RichContent } from '../components/RichContent';
import { CustomDropdown } from '../components/CustomDropdown';
import { isFirebaseConfigured } from '../firebase';
import { signInWithEmail, signInWithGoogle } from '../services/dataService';
import type { AdminTab, BlogPost, PostReport, UserProfile } from '../types';
import { analyzeModeration, formatCompactNumber, formatShortDate } from '../utils/blogLogic';

interface AdminPageProps {
  currentUser: UserProfile | null;
  posts: BlogPost[];
  users: UserProfile[];
  reports: PostReport[];
  onAdminSignedIn: (user: UserProfile) => void;
  onApprovePost: (postId: string) => Promise<void>;
  onRejectPost: (postId: string) => Promise<void>;
  onUnpublishPost: (postId: string) => Promise<void>;
  onDeletePost: (postId: string) => Promise<void>;
  onToggleBan: (userId: string) => Promise<void>;
  onDismissReport: (reportId: string) => Promise<void>;
  onRemoveReportedPost: (report: PostReport) => Promise<void>;
  onExitAdmin: () => void;
  onRefresh: () => Promise<void>;
}

export function AdminPage({
  currentUser,
  posts,
  users,
  reports,
  onAdminSignedIn,
  onApprovePost,
  onRejectPost,
  onUnpublishPost,
  onDeletePost,
  onToggleBan,
  onDismissReport,
  onRemoveReportedPost,
  onExitAdmin,
  onRefresh,
}: AdminPageProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [blogSearch, setBlogSearch] = useState('');
  const [previewPost, setPreviewPost] = useState<BlogPost | null>(null);
  const [pendingSearch, setPendingSearch] = useState('');
  const [blogStatus, setBlogStatus] = useState('all');
  const [blogCategory, setBlogCategory] = useState('all');
  const [userSearch, setUserSearch] = useState('');
  const [userStatus, setUserStatus] = useState('all');
  const [reportStatus, setReportStatus] = useState('all');

  // Admin Login Gate state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const isAdmin = currentUser?.role === 'admin';

  const pendingPosts = useMemo(() => posts.filter((p) => p.status === 'pending'), [posts]);
  const openReports = useMemo(() => reports.filter((r) => r.status === 'open'), [reports]);
  const filteredPendingPosts = useMemo(() => pendingPosts.filter((p) => `${p.title} ${p.authorName}`.toLowerCase().includes(pendingSearch.toLowerCase())), [pendingPosts, pendingSearch]);
  const filteredBlogs = useMemo(() => posts.filter((p) => (blogStatus === 'all' || p.status === blogStatus) && (blogCategory === 'all' || p.category === blogCategory) && `${p.title} ${p.authorName}`.toLowerCase().includes(blogSearch.toLowerCase())), [posts, blogStatus, blogCategory, blogSearch]);
  const filteredUsers = useMemo(() => users.filter((u) => (userStatus === 'all' || (userStatus === 'banned' ? u.isBanned : !u.isBanned)) && `${u.displayName} ${u.email}`.toLowerCase().includes(userSearch.toLowerCase())), [users, userStatus, userSearch]);
  const filteredReports = useMemo(() => reports.filter((r) => reportStatus === 'all' || r.status === reportStatus), [reports, reportStatus]);

  const searchablePosts = useMemo(() => {
    const q = blogSearch.trim().toLowerCase();
    return posts.filter((p) => {
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.status.toLowerCase().includes(q)
      );
    });
  }, [posts, blogSearch]);

  const handleAdminLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await signInWithEmail(email, password);
      if (res.user.role !== 'admin') {
        setAuthError('This account does not have administrator privileges.');
        return;
      }
      onAdminSignedIn(res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleAdmin = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      const user = await signInWithGoogle();
      if (user.role !== 'admin') {
        setAuthError('Signed in, but this Google account is not an administrator.');
        return;
      }
      onAdminSignedIn(user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F9F8F6] px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#ECEAE4] bg-white p-7 shadow-xl shadow-black/[0.04]">
          <button
            type="button"
            onClick={onExitAdmin}
            className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B6B6B] transition hover:text-[#1A1A1A]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to The Farming Foundation
          </button>

          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1A1A1A] text-white">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-[#1A1A1A]">
            Editorial Admin Console
          </h1>
          <button type="button" onClick={() => void onRefresh()} className="mt-3 rounded-full border border-[#ECEAE4] px-3 py-1.5 text-xs font-semibold text-[#6B6B6B] hover:bg-[#F9F8F6]">
            Refresh dashboard
          </button>
          <p className="mt-1.5 text-sm text-[#6B6B6B]">
            Restricted moderation workspace. Sign in with an administrator account to continue.
          </p>

          <form onSubmit={handleAdminLogin} className="mt-6 space-y-3.5">
            <div>
              <label
                htmlFor="admin-email"
                className="mb-1 block text-xs font-semibold text-[#1A1A1A]"
              >
                Admin email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@blog.com"
                className="w-full rounded-2xl border border-[#ECEAE4] bg-[#F9F8F6] px-4 py-2.5 text-sm text-[#1A1A1A] focus:border-[#E05A47] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1 block text-xs font-semibold text-[#1A1A1A]"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-2xl border border-[#ECEAE4] bg-[#F9F8F6] px-4 py-2.5 text-sm text-[#1A1A1A] focus:border-[#E05A47] focus:bg-white focus:outline-none"
              />
            </div>

            {authError && (
              <p className="rounded-2xl bg-[#E05A47]/10 px-3.5 py-2.5 text-xs font-medium text-[#B53D2C]">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-full bg-[#1A1A1A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#333333] disabled:opacity-60"
            >
              {authLoading ? 'Verifying...' : 'Sign in to Admin'}
            </button>
          </form>

          {isFirebaseConfigured && (
            <button
              type="button"
              disabled={authLoading}
              onClick={handleGoogleAdmin}
              className="mt-3 w-full rounded-full border border-[#E5E2DB] bg-white px-5 py-2.5 text-xs font-semibold text-[#1A1A1A] transition hover:bg-[#F9F8F6]"
            >
              Sign in with Google Admin
            </button>
          )}

          <p className="mt-5 rounded-2xl bg-[#F9F8F6] px-4 py-3 text-[11px] leading-relaxed text-[#6B6B6B]">
            Demo credentials: <strong className="text-[#1A1A1A]">admin@blog.com</strong> /{' '}
            <strong className="text-[#1A1A1A]">admin123</strong>
          </p>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; count?: number }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'pending', label: 'Pending Approvals', count: pendingPosts.length },
    { id: 'blogs', label: 'All Blogs', count: posts.length },
    { id: 'users', label: 'Users Directory', count: users.length },
    { id: 'reports', label: 'Reported Posts', count: openReports.length },
  ];

  return (
    <div className="min-h-screen bg-[#F9F8F6] px-4 pb-16 pt-6 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ECEAE4] pb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#1A1A1A] text-white">
              <LayoutDashboard className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-serif text-xl font-bold text-[#1A1A1A]">
                The Farming Foundation Admin Console
              </h1>
              <button type="button" onClick={() => void onRefresh()} className="mt-2 rounded-full border border-[#ECEAE4] px-3 py-1.5 text-xs font-semibold text-[#6B6B6B] hover:bg-[#F9F8F6]">
                Refresh data
              </button>
              <p className="text-xs text-[#6B6B6B]">Signed in as {currentUser.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onExitAdmin}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E2DB] bg-white px-4 py-2 text-xs font-semibold text-[#1A1A1A] transition hover:bg-[#F2F0EB]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to site
          </button>
        </header>

        {/* Admin Tabs */}
        <div
          role="tablist"
          aria-label="Admin sections"
          className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1"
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
                  <span
                    className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] ${
                      active
                        ? 'bg-white/20 text-white'
                        : item.id === 'pending' && item.count > 0
                          ? 'bg-[#E05A47]/15 text-[#C94A38]'
                          : 'bg-[#F2F0EB] text-[#6B6B6B]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Overview */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <StatCard label="Total users" value={users.length} icon={Users} />
              <StatCard label="Total blogs" value={posts.length} icon={Eye} />
              <StatCard
                label="Pending approvals"
                value={pendingPosts.length}
                icon={Sparkles}
                accent={pendingPosts.length > 0}
              />
              <StatCard
                label="Active reports"
                value={openReports.length}
                icon={Flag}
                accent={openReports.length > 0}
              />
            </div>

            {pendingPosts.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#E05A47]/25 bg-white p-6">
                <div>
                  <h2 className="font-serif text-lg font-bold text-[#1A1A1A]">
                    {pendingPosts.length} submission{pendingPosts.length === 1 ? '' : 's'} ready to review
                  </h2>
                  <p className="mt-1 text-sm text-[#6B6B6B]">
                    Open the approval queue to preview drafts, check the AI moderation scan, and publish.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('pending')}
                  className="rounded-full bg-[#E05A47] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#C94A38]"
                >
                  Open queue
                </button>
              </div>
            )}
          </div>
        )}

        {/* Pending Approvals */}
        {tab === 'pending' && (
          <div className="space-y-4">
            <FilterBar>
              <input value={pendingSearch} onChange={(e) => setPendingSearch(e.target.value)} placeholder="Search pending posts..." className="flex-1 rounded-full border border-[#ECEAE4] px-4 py-2 text-sm" />
            </FilterBar>
            {filteredPendingPosts.length === 0 ? (
              <div className="rounded-3xl border border-[#ECEAE4] bg-white px-6 py-14 text-center">
                <CheckCircle2 className="mx-auto mb-3 h-8 w-8 text-[#2F6D4F]" />
                <p className="font-serif text-lg font-bold text-[#1A1A1A]">
                  Approval queue is clear
                </p>
                <p className="mt-1 text-sm text-[#6B6B6B]">
                  All submitted articles have been reviewed.
                </p>
              </div>
            ) : (
              filteredPendingPosts.map((post) => {
                const mod = analyzeModeration(post);
                const badgeClass =
                  mod.level === 'flagged'
                    ? 'bg-[#9E2A2B]/12 text-[#9E2A2B]'
                    : mod.level === 'review'
                      ? 'bg-[#D97706]/12 text-[#92400E]'
                      : 'bg-[#2F6D4F]/12 text-[#23533C]';
                const ModIcon = mod.level === 'clean' ? ShieldCheck : AlertTriangle;

                return (
                  <div
                    key={post.id}
                    className="flex flex-col gap-4 rounded-3xl border border-[#ECEAE4] bg-white p-5 sm:flex-row sm:items-start"
                  >
                    <div className="w-full shrink-0 overflow-hidden rounded-2xl sm:w-44">
                      <CoverImage src={post.coverImage} alt={post.title} category={post.category} />
                    </div>
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#E05A47]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#C94A38]">
                          {post.category}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass}`}
                        >
                          <ModIcon className="h-3 w-3" />
                          AI Scan: {mod.label}
                        </span>
                      </div>
                      <h2 className="font-serif text-lg font-bold text-[#1A1A1A]">
                        {post.title}
                      </h2>
                      <p className="line-clamp-2 text-sm text-[#6B6B6B]">{post.excerpt}</p>
                      <p className="text-xs text-[#6B6B6B]">
                        By <strong className="text-[#1A1A1A]">{post.authorName}</strong> ·{' '}
                        {formatShortDate(post.createdAt)} · {mod.reasons[0]}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => void onApprovePost(post.id)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#1A1A1A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#333333]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve &amp; Publish
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewPost(post)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#ECEAE4] bg-white px-4 py-2 text-xs font-semibold text-[#1A1A1A] hover:bg-[#F9F8F6]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Quick Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => void onRejectPost(post.id)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#E05A47]/30 px-4 py-2 text-xs font-semibold text-[#C94A38] hover:bg-[#E05A47]/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Reject / Delete
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* All Blogs Table */}
        {tab === 'blogs' && (
          <div className="space-y-4">
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6B6B]" />
              <input
                type="search"
                value={blogSearch}
                onChange={(e) => setBlogSearch(e.target.value)}
                placeholder="Search all blogs by title, author, status..."
                aria-label="Search all blogs"
                className="w-full rounded-full border border-[#ECEAE4] bg-white py-2.5 pl-10 pr-4 text-sm focus:border-[#E05A47] focus:outline-none"
              />
            </div>
            <FilterBar>
              <div className="w-44"><CustomDropdown value={blogStatus} onChange={setBlogStatus} options={[['all','All statuses'],['published','Published'],['pending','Pending'],['draft','Draft'],['rejected','Rejected']].map(([value,label]) => ({ value, label }))} /></div>
              <div className="w-44"><CustomDropdown value={blogCategory} onChange={setBlogCategory} options={['all','Tech','Design','Lifestyle','Business','Travel','Personal','News','Livestock'].map((value) => ({ value, label: value === 'all' ? 'All categories' : value }))} /></div>
            </FilterBar>

            <div className="overflow-x-auto rounded-3xl border border-[#ECEAE4] bg-white">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#ECEAE4] text-xs font-semibold text-[#6B6B6B]">
                    <th className="px-5 py-3.5">Article</th>
                    <th className="px-4 py-3.5">Author</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Views</th>
                    <th className="px-4 py-3.5 text-right">Likes</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEAE4]">
                  {filteredBlogs.map((post) => (
                    <tr key={post.id} className="hover:bg-[#F9F8F6]/70">
                      <td className="px-5 py-3.5">
                        <p className="max-w-xs truncate font-serif font-bold text-[#1A1A1A]">
                          {post.title}
                        </p>
                        <p className="text-xs text-[#6B6B6B]">{post.category}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-[#1A1A1A]">
                        {post.authorName}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                            post.status === 'published'
                              ? 'bg-[#2F6D4F]/12 text-[#23533C]'
                              : post.status === 'pending'
                                ? 'bg-[#E05A47]/12 text-[#C94A38]'
                                : 'bg-[#ECEAE4] text-[#4A4640]'
                          }`}
                        >
                          {post.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right text-xs text-[#6B6B6B] tabular-nums">
                        {formatCompactNumber(post.views)}
                      </td>
                      <td className="px-4 py-3.5 text-right text-xs text-[#6B6B6B] tabular-nums">
                        {formatCompactNumber(post.likesCount)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {post.status === 'published' ? (
                            <button
                              type="button"
                              onClick={() => void onUnpublishPost(post.id)}
                              className="rounded-full border border-[#ECEAE4] px-3 py-1 text-[11px] font-semibold text-[#1A1A1A] hover:bg-[#F2F0EB]"
                            >
                              Unpublish
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void onApprovePost(post.id)}
                              className="rounded-full bg-[#1A1A1A] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#333333]"
                            >
                              Publish
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void onDeletePost(post.id)}
                            aria-label={`Delete ${post.title}`}
                            className="rounded-full p-1.5 text-[#6B6B6B] hover:bg-[#E05A47]/10 hover:text-[#C94A38]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Users Directory */}
        {tab === 'users' && (
          <div className="space-y-4"><FilterBar><input value={userSearch} onChange={(e) => setUserSearch(e.target.value)} placeholder="Search users by name or email..." className="flex-1 rounded-full border border-[#ECEAE4] px-4 py-2 text-sm" /><div className="w-40"><CustomDropdown value={userStatus} onChange={setUserStatus} options={[{value:'all',label:'All users'},{value:'active',label:'Active'},{value:'banned',label:'Banned'}]} /></div></FilterBar><div className="overflow-x-auto rounded-3xl border border-[#ECEAE4] bg-white">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#ECEAE4] text-xs font-semibold text-[#6B6B6B]">
                  <th className="px-5 py-3.5">Member</th>
                  <th className="px-4 py-3.5">Email</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Joined</th>
                  <th className="px-5 py-3.5 text-right">Status / Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAE4]">
                {filteredUsers.map((u) => (
                  <tr key={u.uid} className="hover:bg-[#F9F8F6]/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={u.displayName} src={u.photoURL} size="sm" />
                        <span className="font-semibold text-[#1A1A1A]">{u.displayName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#6B6B6B]">{u.email}</td>
                    <td className="px-4 py-3.5 text-xs font-semibold capitalize text-[#1A1A1A]">
                      {u.role}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#6B6B6B]">
                      {formatShortDate(u.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {u.uid === currentUser.uid ? (
                        <span className="text-xs text-[#6B6B6B]">Current admin</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void onToggleBan(u.uid)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                            u.isBanned
                              ? 'bg-[#2F6D4F]/12 text-[#23533C] hover:bg-[#2F6D4F]/20'
                              : 'bg-[#E05A47]/12 text-[#C94A38] hover:bg-[#E05A47]/20'
                          }`}
                        >
                          <Ban className="h-3.5 w-3.5" />
                          {u.isBanned ? 'Unban User' : 'Ban User'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div></div>
        )}

        {/* Reported Posts */}
        {tab === 'reports' && (
          <div className="space-y-4">
            <FilterBar><div className="w-48"><CustomDropdown value={reportStatus} onChange={setReportStatus} options={[{value:'all',label:'All report statuses'},{value:'open',label:'Open'},{value:'dismissed',label:'Dismissed'},{value:'removed',label:'Removed'}]} /></div></FilterBar>
            {filteredReports.length === 0 ? (
              <div className="rounded-3xl border border-[#ECEAE4] bg-white px-6 py-14 text-center">
                <Flag className="mx-auto mb-3 h-7 w-7 text-[#6B6B6B]" />
                <p className="font-serif text-lg font-bold text-[#1A1A1A]">No reports logged</p>
              </div>
            ) : (
              filteredReports.map((report) => (
                <div
                  key={report.id}
                  className="flex flex-col gap-4 rounded-2xl border border-[#ECEAE4] bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                          report.status === 'open'
                            ? 'bg-[#E05A47]/12 text-[#C94A38]'
                            : 'bg-[#ECEAE4] text-[#4A4640]'
                        }`}
                      >
                        {report.status}
                      </span>
                      <span className="text-xs font-semibold text-[#1A1A1A]">
                        {report.reason}
                      </span>
                    </div>
                    <p className="font-serif text-base font-bold text-[#1A1A1A]">
                      {report.postTitle}
                    </p>
                    {report.details && (
                      <p className="text-xs leading-relaxed text-[#6B6B6B]">{report.details}</p>
                    )}
                    <p className="text-[11px] text-[#6B6B6B]">
                      Reported by {report.reporterName} · {formatShortDate(report.createdAt)}
                    </p>
                  </div>

                  {report.status === 'open' && (
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void onDismissReport(report.id)}
                        className="rounded-full border border-[#ECEAE4] px-4 py-2 text-xs font-semibold text-[#1A1A1A] hover:bg-[#F9F8F6]"
                      >
                        Dismiss
                      </button>
                      <button
                        type="button"
                        onClick={() => void onRemoveReportedPost(report)}
                        className="rounded-full bg-[#E05A47] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C94A38]"
                      >
                        Remove Post
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Quick Preview Modal */}
      {previewPost && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewPost(null);
          }}
        >
          <div className="animate-modal-in max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#ECEAE4] bg-white p-6 shadow-2xl sm:p-8">
            <div className="mb-4 flex items-center justify-between">
              <span className="rounded-full bg-[#E05A47]/10 px-3 py-1 text-xs font-semibold text-[#C94A38]">
                Quick Preview · {previewPost.category}
              </span>
              <button
                type="button"
                onClick={() => setPreviewPost(null)}
                aria-label="Close preview"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#6B6B6B] hover:bg-[#F9F8F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <h2 className="font-serif text-2xl font-bold text-[#1A1A1A]">
              {previewPost.title}
            </h2>
            <p className="mt-2 text-sm text-[#6B6B6B]">{previewPost.excerpt}</p>
            <div className="my-5 overflow-hidden rounded-2xl border border-[#ECEAE4]">
              <CoverImage src={previewPost.coverImage} alt={previewPost.title} />
            </div>
            <RichContent content={previewPost.content} />
            <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-[#ECEAE4] pt-4">
              <button
                type="button"
                onClick={() => {
                  const id = previewPost.id;
                  setPreviewPost(null);
                  void onRejectPost(id);
                }}
                className="rounded-full border border-[#E05A47]/30 px-4 py-2 text-xs font-semibold text-[#C94A38] hover:bg-[#E05A47]/10"
              >
                Reject / Delete
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = previewPost.id;
                  setPreviewPost(null);
                  void onApprovePost(id);
                }}
                className="rounded-full bg-[#1A1A1A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#333333]"
              >
                Approve &amp; Publish
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  accent = false,
}: {
  label: string;
  value: number;
  icon: typeof Users;
  accent?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-[#ECEAE4] bg-white p-5">
      <div className="flex items-center gap-2 text-xs font-medium text-[#6B6B6B]">
        <Icon className={`h-4 w-4 ${accent ? 'text-[#E05A47]' : 'text-[#6B6B6B]'}`} />
        {label}
      </div>
      <p className="mt-2 font-serif text-3xl font-bold text-[#1A1A1A] tabular-nums">
        {value}
      </p>
    </div>
  );
}

function FilterBar({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#ECEAE4] bg-white p-3">{children}</div>;
}
