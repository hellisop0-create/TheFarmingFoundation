import { Bookmark, PenLine } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getRedirectResult, onAuthStateChanged } from 'firebase/auth';
import { AuthModal } from './components/AuthModal';
import { Avatar } from './components/Avatar';
import { BlogCard } from './components/BlogCard';
import { BottomNav } from './components/BottomNav';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastHost } from './components/ToastHost';
import { AdminPage } from './pages/AdminPage';
import { BlogDetailPage } from './pages/BlogDetailPage';
import { HomePage } from './pages/HomePage';
import { ProfilePage } from './pages/ProfilePage';
import { WritePage } from './pages/WritePage';
import {
  addComment,
  deleteComment,
  deletePostById,
  getLikedPostIdsForUser,
  getLocalComments,
  getLocalPosts,
  getLocalReports,
  getLocalUsers,
  getSessionUser,
  incrementPostShare,
  incrementPostView,
  initializeDataLayer,
  loadEditorDraft,
  saveEditorDraft,
  savePost,
  setSessionUserId,
  signOutUser,
  submitReport,
  toggleLikePost,
  toggleSavePost,
  toggleUserBan,
  updatePostStatus,
  updateReportStatus,
  updateUserProfile,
  type SavePostInput,
} from './services/dataService';
import { auth } from './firebase';
import type {
  AppRoute,
  BlogComment,
  BlogPost,
  PostReport,
  ToastMessage,
  UserProfile,
} from './types';

function readInitialRoute(): AppRoute {
  if (typeof window === 'undefined') return { page: 'home' };
  const path = window.location.pathname;
  if (path === '/adminsite' || path.startsWith('/adminsite/')) {
    return { page: 'admin' };
  }
  return { page: 'home' };
}

function TheFarmingFoundationApp() {
  const [route, setRoute] = useState<AppRoute>(() => readInitialRoute());
  const [posts, setPosts] = useState<BlogPost[]>(() => getLocalPosts());
  const [users, setUsers] = useState<UserProfile[]>(() => getLocalUsers());
  const [comments, setComments] = useState<BlogComment[]>(() => getLocalComments());
  const [reports, setReports] = useState<PostReport[]>(() => getLocalReports());
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => getSessionUser());
  const [likedPostIds, setLikedPostIds] = useState<string[]>(() =>
    getLikedPostIdsForUser(getSessionUser()?.uid ?? null),
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [leavePrompt, setLeavePrompt] = useState<AppRoute | null>(null);
  const [writeDirty, setWriteDirty] = useState(false);
  const [isHeaderScrolled, setIsHeaderScrolled] = useState(false);
  const writeDirtyRef = useRef(false);
  const handleWriteDirtyChange = useCallback((dirty: boolean) => {
    writeDirtyRef.current = dirty;
    setWriteDirty(dirty);
  }, []);

  useEffect(() => {
    const onScroll = () => setIsHeaderScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const pushToast = useCallback(
    (message: string, tone: ToastMessage['tone'] = 'info') => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3800);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Boot data layer
  useEffect(() => {
    let active = true;
    const session = getSessionUser();
    setCurrentUser(session);
    setLikedPostIds(getLikedPostIdsForUser(session?.uid ?? null));
    setComments(getLocalComments());

    void initializeDataLayer().then((data) => {
      if (!active) return;
      setPosts(data.posts);
      setUsers(data.users);
      setReports(data.reports);
    });

    return () => {
      active = false;
    };
  }, []);

  // Firebase persistence is authoritative when configured. Do not let the local
  // seed repository replace an authenticated Firebase session during boot.
  useEffect(() => {
    if (!auth) return;
    void getRedirectResult(auth).then((result) => {
      console.info('[The Farming Foundation auth] redirect result', {
        user: result?.user?.email ?? null,
      });
    }).catch((error) => {
      console.error('[The Farming Foundation auth] redirect sign-in failed', error);
    });
    return onAuthStateChanged(auth, (firebaseUser) => {
      console.info('[The Farming Foundation auth] auth state changed', {
        uid: firebaseUser?.uid ?? null,
        email: firebaseUser?.email ?? null,
        emailVerified: firebaseUser?.emailVerified ?? null,
      });
      const session = getSessionUser();
      if (firebaseUser) {
        const isBootstrapAdmin = firebaseUser.email?.toLowerCase() === 'grandszaheer01@gmail.com';
        const redirectUser: UserProfile = session ?? {
          uid: firebaseUser.uid,
          displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Reader',
          email: firebaseUser.email || '',
          photoURL: firebaseUser.photoURL || '',
          bio: 'Writer and reader at The Farming Foundation.',
          role: isBootstrapAdmin ? 'admin' : 'user',
          isBanned: false,
          savedPostIds: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        if (isBootstrapAdmin && redirectUser.role !== 'admin') redirectUser.role = 'admin';
        setSessionUserId(redirectUser.uid);
        setCurrentUser(redirectUser);
        setLikedPostIds(getLikedPostIdsForUser(redirectUser.uid));
      } else if (!firebaseUser) {
        // Firebase emits an initial null value while restoring persistence.
        // Do not wipe a valid local session during that short boot window.
        if (!getSessionUser()) {
          setCurrentUser(null);
          setLikedPostIds([]);
        }
      }
    });
  }, []);

  // Sync browser URL for /adminsite
  useEffect(() => {
    const onPopState = () => {
      if (route.page === 'write' && writeDirtyRef.current) {
        window.history.pushState({}, '', '/');
        setLeavePrompt({ page: 'home' });
        return;
      }
      setRoute(readInitialRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [route.page, writeDirty]);

  const navigate = useCallback((next: AppRoute) => {
    if (route.page === 'write' && next.page !== 'write' && writeDirtyRef.current) {
      const draft = loadEditorDraft();
      const hasUnsavedText = Boolean(draft && (draft.title.trim() || draft.excerpt.trim() || draft.content.trim()));
      if (hasUnsavedText) {
        setLeavePrompt(next);
        return;
      }
    }
    if (next.page === 'write' && !currentUser) {
      setAuthModalOpen(true);
      return;
    }
    setRoute(next);
    const targetPath = next.page === 'admin' ? '/adminsite' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentUser, route.page, writeDirty]);

  const leaveWithoutSaving = useCallback(() => {
    if (!leavePrompt) return;
    saveEditorDraft(null);
    writeDirtyRef.current = false;
    setWriteDirty(false);
    setRoute(leavePrompt);
    const targetPath = leavePrompt.page === 'admin' ? '/adminsite' : '/';
    if (window.location.pathname !== targetPath) window.history.pushState({}, '', targetPath);
    setLeavePrompt(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [leavePrompt]);

  const stayOnWritePage = useCallback(() => {
    writeDirtyRef.current = true;
    setWriteDirty(true);
    setLeavePrompt(null);
  }, []);

  const handleOpenPost = useCallback(
    (postId: string) => {
      void incrementPostView(postId).then(setPosts);
      navigate({ page: 'detail', postId });
    },
    [navigate],
  );

  const handleAuthSuccess = useCallback(
    (user: UserProfile, notice?: string) => {
      setCurrentUser(user);
      setUsers(getLocalUsers());
      setLikedPostIds(getLikedPostIdsForUser(user.uid));
      if (notice) pushToast(notice, 'success');
    },
    [pushToast],
  );

  const handleSignOut = useCallback(async () => {
    await signOutUser();
    setCurrentUser(null);
    setLikedPostIds([]);
    pushToast('Signed out.', 'info');
  }, [pushToast]);

  const handleToggleLike = useCallback(
    async (postId: string) => {
      if (!currentUser) {
        setAuthModalOpen(true);
        return;
      }
      if (currentUser.isBanned) {
        pushToast('Suspended accounts cannot like posts.', 'error');
        return;
      }
      const wasLiked = likedPostIds.includes(postId);
      setLikedPostIds((prev) => wasLiked ? prev.filter((id) => id !== postId) : [...prev, postId]);
      setPosts((prev) => prev.map((post) => post.id === postId
        ? { ...post, likesCount: Math.max(0, (post.likesCount || 0) + (wasLiked ? -1 : 1)) }
        : post));
      const res = await toggleLikePost(postId, currentUser);
      setPosts(res.posts);
      setLikedPostIds(getLikedPostIdsForUser(currentUser.uid));
    },
    [currentUser, likedPostIds, pushToast],
  );

  const handleToggleSave = useCallback(
    async (postId: string) => {
      if (!currentUser) {
        setAuthModalOpen(true);
        return;
      }
      const wasSaved = Boolean(currentUser.savedPostIds?.includes(postId));
      const optimisticSavedPostIds = wasSaved
        ? (currentUser.savedPostIds || []).filter((id) => id !== postId)
        : [...(currentUser.savedPostIds || []), postId];
      setCurrentUser({ ...currentUser, savedPostIds: optimisticSavedPostIds });
      const res = await toggleSavePost(postId, currentUser);
      setPosts(res.posts);
      setCurrentUser(res.user);
      setUsers(getLocalUsers());
      pushToast(res.saved ? 'Saved to your bookmarks.' : 'Removed from bookmarks.', 'info');
    },
    [currentUser, pushToast],
  );

  const handleShare = useCallback(
    async (post: BlogPost) => {
      const shareUrl = `${window.location.origin}/?post=${encodeURIComponent(post.id)}`;
      const copyLink = async () => {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(shareUrl);
          return;
        }
        const input = document.createElement('textarea');
        input.value = shareUrl;
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.focus();
        input.select();
        document.execCommand('copy');
        input.remove();
      };
      try {
        if (navigator.share) {
          await navigator.share({ title: post.title, text: post.excerpt, url: shareUrl });
        } else {
          await copyLink();
        }
        const nextPosts = await incrementPostShare(post.id);
        setPosts(nextPosts);
        pushToast('Link ready to share.', 'success');
      } catch {
        // User dismissed share sheet; copy fallback quietly
        await copyLink().catch(() => undefined);
        pushToast('Article link copied to clipboard.', 'info');
      }
    },
    [pushToast],
  );

  const handleAddComment = useCallback(
    async (postId: string, body: string, parentId?: string) => {
      if (!currentUser) {
        setAuthModalOpen(true);
        return;
      }
      try {
        const res = await addComment(postId, currentUser, body, parentId);
        setComments(res.comments);
        setPosts(res.posts);
        pushToast('Comment posted.', 'success');
      } catch (err) {
        pushToast(err instanceof Error ? err.message : 'Could not post comment.', 'error');
      }
    },
    [currentUser, pushToast],
  );

  const handleDeleteComment = useCallback(
    async (postId: string, commentId: string) => {
      if (!currentUser) return;
      const res = await deleteComment(postId, commentId, currentUser);
      setComments(res.comments);
      setPosts(res.posts);
      pushToast('Comment removed.', 'info');
    },
    [currentUser, pushToast],
  );

  const handleSubmitReport = useCallback(
    async (post: BlogPost, reason: string, details: string) => {
      if (!currentUser) {
        setAuthModalOpen(true);
        return;
      }
      const next = await submitReport(post, currentUser, reason, details);
      setReports(next);
      pushToast('Report sent to our editorial team.', 'warning');
    },
    [currentUser, pushToast],
  );

  const handleSavePost = useCallback(
    async (input: SavePostInput) => {
      if (!currentUser) {
        setAuthModalOpen(true);
        return;
      }
      const next = await savePost(currentUser, input);
      setPosts(next);
      if (input.status === 'pending') {
        navigate({ page: 'profile', initialTab: 'pending' });
        pushToast('Post submitted! Waiting for admin approval.', 'warning');
      } else {
        navigate({ page: 'profile', initialTab: 'drafts' });
        pushToast('Draft saved to your profile.', 'success');
      }
    },
    [currentUser, navigate, pushToast],
  );

  const handleDeletePost = useCallback(
    async (postId: string) => {
      if (!currentUser) return;
      const next = await deletePostById(postId, currentUser);
      setPosts(next);
      setComments(getLocalComments());
      pushToast('Post deleted.', 'info');
    },
    [currentUser, pushToast],
  );

  const handleUpdateProfile = useCallback(
    async (patch: { displayName: string; bio: string; photoURL: string }) => {
      if (!currentUser) return;
      try {
        const updated = await updateUserProfile(currentUser, patch);
        setCurrentUser(updated);
        setUsers(getLocalUsers());
        setPosts((prev) =>
          prev.map((p) =>
            p.authorId === updated.uid
              ? {
                  ...p,
                  authorName: updated.displayName,
                  authorBio: updated.bio,
                  authorAvatar: updated.photoURL,
                }
              : p,
          ),
        );
        pushToast('Profile updated.', 'success');
      } catch (err) {
        pushToast(err instanceof Error ? err.message : 'Update failed.', 'error');
      }
    },
    [currentUser, pushToast],
  );

  const activePost = useMemo(
    () =>
      route.page === 'detail'
        ? posts.find((p) => p.id === route.postId && p.status === 'published') ?? null
        : null,
    [route, posts],
  );

  const editPost = useMemo(
    () =>
      route.page === 'write' && route.editPostId
        ? posts.find((p) => p.id === route.editPostId)
        : undefined,
    [route, posts],
  );

  const savedPosts = useMemo(() => {
    if (!currentUser) return [];
    const set = new Set(currentUser.savedPostIds || []);
    return posts.filter((p) => set.has(p.id) && p.status === 'published');
  }, [posts, currentUser]);

  const requireWriteAuth = useCallback(() => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return false;
    }
    return true;
  }, [currentUser]);

  // Dedicated guarded /adminsite view
  if (route.page === 'admin') {
    return (
      <>
        <ToastHost toasts={toasts} onDismiss={dismissToast} />
        <AdminPage
          currentUser={currentUser}
          posts={posts}
          users={users}
          reports={reports}
          onAdminSignedIn={(adminUser) => {
            handleAuthSuccess(adminUser, 'Admin access granted.');
          }}
          onApprovePost={async (postId) => {
            if (!currentUser) return;
            const next = await updatePostStatus(postId, 'published', currentUser);
            setPosts(next);
            pushToast('Post approved and published live!', 'success');
          }}
          onRejectPost={async (postId) => {
            if (!currentUser) return;
            const next = await deletePostById(postId, currentUser);
            setPosts(next);
            pushToast('Submission removed.', 'info');
          }}
          onUnpublishPost={async (postId) => {
            if (!currentUser) return;
            const next = await updatePostStatus(postId, 'draft', currentUser);
            setPosts(next);
            pushToast('Post moved back to drafts.', 'info');
          }}
          onDeletePost={async (postId) => {
            if (!currentUser) return;
            const next = await deletePostById(postId, currentUser);
            setPosts(next);
            pushToast('Post permanently deleted.', 'info');
          }}
          onToggleBan={async (userId) => {
            if (!currentUser) return;
            const nextUsers = await toggleUserBan(userId, currentUser);
            setUsers(nextUsers);
            const target = nextUsers.find((u) => u.uid === userId);
            pushToast(
              target?.isBanned
                ? `${target.displayName} has been banned.`
                : `${target?.displayName ?? 'User'} has been unbanned.`,
              target?.isBanned ? 'warning' : 'success',
            );
          }}
          onDismissReport={async (reportId) => {
            if (!currentUser) return;
            const next = await updateReportStatus(reportId, 'dismissed', currentUser);
            setReports(next);
            pushToast('Report dismissed.', 'info');
          }}
          onRemoveReportedPost={async (report) => {
            if (!currentUser) return;
            const nextPosts = await deletePostById(report.postId, currentUser);
            setPosts(nextPosts);
            const nextReports = await updateReportStatus(report.id, 'removed', currentUser);
            setReports(nextReports);
            pushToast('Reported post removed.', 'warning');
          }}
          onExitAdmin={() => navigate({ page: 'home' })}
          onRefresh={async () => {
            const data = await initializeDataLayer();
            console.info('[The Farming Foundation admin] refresh result', {
              posts: data.posts.length,
              pendingPosts: data.posts.filter((post) => post.status === 'pending').length,
              users: data.users.length,
              reports: data.reports.length,
            });
            setPosts(data.posts);
            setUsers(data.users);
            setReports(data.reports);
            setComments(getLocalComments());
            pushToast('Dashboard data refreshed.', 'success');
          }}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9F8F6] text-[#1A1A1A]">
      <ToastHost toasts={toasts} onDismiss={dismissToast} />

      {/* Clean Editorial Top Bar (3-zone contract) */}
      <header className="sticky top-0 z-40 border-b border-[#ECEAE4]/80 bg-[#F9F8F6]/90 backdrop-blur-md">
        <div className="relative mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3.5 sm:gap-8 sm:px-6">
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            className={`flex max-w-[220px] items-center whitespace-nowrap shrink-0 transition-opacity duration-150 ease-linear ${isHeaderScrolled ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
            tabIndex={isHeaderScrolled ? -1 : 0}
          >
            <img src="https://i.postimg.cc/66m824CT/Gemini-Generated-Image-b7b71866faa7d945.png" alt="The Farming Foundation" className="h-12 w-auto max-w-[145px] object-contain sm:h-14 sm:max-w-none" />
          </button>

          <nav
            aria-label="Desktop navigation"
            className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-6 text-sm font-medium text-[#6B6B6B] md:flex"
          >
            {(
              [
                ['home', 'Stories'],
                ['explore', 'Explore'],
                ['saved', 'Saved'],
              ] as const
            ).map(([page, label]) => (
              <button
                key={page}
                type="button"
                onClick={() => navigate({ page })}
                className={`whitespace-nowrap shrink-0 transition hover:text-[#1A1A1A] ${
                  route.page === page ? 'font-semibold text-[#1A1A1A]' : ''
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex min-w-0 shrink-0 items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={() => navigate({ page: 'write' })}
              className="inline-flex items-center gap-1 rounded-full bg-[#E05A47] px-2.5 py-2 text-[11px] font-semibold text-white transition hover:bg-[#C94A38] sm:gap-1.5 sm:px-4 sm:text-xs"
            >
              <PenLine className="h-3.5 w-3.5" />
              Post a blog
            </button>
            {currentUser ? (
              <button
                type="button"
                onClick={() => navigate({ page: 'profile' })}
                aria-label={`Open profile for ${currentUser.displayName}`}
                className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-[#ECEAE4] bg-white py-1 pl-1 pr-2 text-[11px] font-semibold text-[#1A1A1A] transition hover:bg-[#F2F0EB] whitespace-nowrap shrink-0 sm:gap-2 sm:pr-3 sm:text-xs"
              >
                <Avatar name={currentUser.displayName} src={currentUser.photoURL} size="xs" />
                <span className="max-w-[96px] truncate">{currentUser.displayName.split(' ')[0]}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center rounded-full border border-[#E05A47] bg-white px-4 py-2 text-xs font-semibold text-[#C94A38] transition hover:!border-[#E05A47] hover:!bg-[#E05A47] hover:!text-white focus-visible:!border-[#E05A47] focus-visible:!bg-[#E05A47] focus-visible:!text-white focus-visible:outline-none"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 sm:pt-8">
        {(route.page === 'home' || route.page === 'explore') && (
          <HomePage
            posts={posts}
            likedPostIds={likedPostIds}
            savedPostIds={currentUser?.savedPostIds ?? []}
            exploreMode={route.page === 'explore'}
            onOpenPost={handleOpenPost}
            onNotify={pushToast}
          />
        )}

        {route.page === 'detail' && activePost && (
          <BlogDetailPage
            post={activePost}
            comments={comments}
            currentUser={currentUser}
            isLiked={likedPostIds.includes(activePost.id)}
            isSaved={Boolean(currentUser?.savedPostIds?.includes(activePost.id))}
            onBack={() => navigate({ page: 'home' })}
            onToggleLike={handleToggleLike}
            onToggleSave={handleToggleSave}
            onShare={handleShare}
            onAddComment={handleAddComment}
            onDeleteComment={handleDeleteComment}
            onSubmitReport={handleSubmitReport}
            onRequireAuth={() => setAuthModalOpen(true)}
          />
        )}

        {route.page === 'detail' && !activePost && (
          <div className="mx-auto max-w-md py-16 text-center">
            <h1 className="font-serif text-2xl font-bold text-[#1A1A1A]">Article unavailable</h1>
            <p className="mt-2 text-sm text-[#6B6B6B]">
              This story may have been moved back to drafts or deleted.
            </p>
            <button
              type="button"
              onClick={() => navigate({ page: 'home' })}
              className="mt-5 rounded-full bg-[#1A1A1A] px-5 py-2.5 text-xs font-semibold text-white"
            >
              Return home
            </button>
          </div>
        )}

        {route.page === 'write' && currentUser && (
          <WritePage
            currentUser={currentUser}
            editPost={editPost}
            onSavePost={handleSavePost}
            onRequireAuth={() => setAuthModalOpen(true)}
            onNotify={pushToast}
            onDirtyChange={handleWriteDirtyChange}
          />
        )}

        {route.page === 'saved' && (
          <div className="animate-fade-up space-y-6 pb-28">
            <div>
              <h1 className="font-serif text-3xl font-bold text-[#1A1A1A]">Saved reading list</h1>
              <p className="mt-1 text-sm text-[#6B6B6B]">
                Essays you bookmarked to revisit later.
              </p>
            </div>

            {!currentUser ? (
              <div className="rounded-3xl border border-[#ECEAE4] bg-white px-6 py-14 text-center">
                <Bookmark className="mx-auto mb-3 h-7 w-7 text-[#E05A47]" />
                <p className="font-serif text-lg font-bold text-[#1A1A1A]">
                  Keep your favorites in one place
                </p>
                <p className="mx-auto mt-1 max-w-sm text-sm text-[#6B6B6B]">
                  Sign in to bookmark stories across every device.
                </p>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="mt-5 rounded-full bg-[#1A1A1A] px-6 py-2.5 text-xs font-semibold text-white"
                >
                  Sign In
                </button>
              </div>
            ) : savedPosts.length === 0 ? (
              <div className="rounded-3xl border border-[#ECEAE4] bg-white px-6 py-14 text-center">
                <PenLine className="mx-auto mb-3 h-7 w-7 text-[#6B6B6B]" />
                <p className="font-serif text-lg font-bold text-[#1A1A1A]">Nothing saved yet</p>
                <p className="mt-1 text-sm text-[#6B6B6B]">
                  Tap the bookmark button on any story to save it here.
                </p>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'home' })}
                  className="mt-5 rounded-full bg-[#1A1A1A] px-5 py-2.5 text-xs font-semibold text-white"
                >
                  Browse stories
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {savedPosts.map((post) => (
                  <BlogCard
                    key={post.id}
                    post={post}
                    isLiked={likedPostIds.includes(post.id)}
                    isSaved
                    onOpen={handleOpenPost}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {route.page === 'profile' && (
          <ProfilePage
            currentUser={currentUser}
            posts={posts}
            comments={comments}
            likedPostIds={likedPostIds}
            initialTab={route.initialTab}
            onOpenPost={handleOpenPost}
            onEditPost={(postId) => {
              if (requireWriteAuth()) navigate({ page: 'write', editPostId: postId });
            }}
            onDeletePost={handleDeletePost}
            onDeleteComment={handleDeleteComment}
            onSubmitDraft={(post) => {
              if (requireWriteAuth()) navigate({ page: 'write', editPostId: post.id });
            }}
            onUpdateProfile={handleUpdateProfile}
            onSignOut={handleSignOut}
            onRequireAuth={() => setAuthModalOpen(true)}
            onGoWrite={() => {
              if (requireWriteAuth()) navigate({ page: 'write' });
            }}
          />
        )}
      </main>

      <BottomNav activePage={route.page} onNavigate={navigate} />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      {leavePrompt && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/20 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-3xl border border-[#DCE0B9] bg-[#FFFDF5] p-6 shadow-2xl">
            <h2 className="font-serif text-xl font-bold text-[#29301D]">Leave without saving?</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#687052]">
              Your post has unsaved changes. If you leave now, this post will be discarded.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={stayOnWritePage} className="rounded-full px-4 py-2 text-xs font-semibold text-[#687052] hover:bg-[#F1E8C7]">
                No, stay
              </button>
              <button type="button" onClick={leaveWithoutSaving} className="rounded-full bg-[#29301D] px-4 py-2 text-xs font-semibold text-white">
                Yes, leave
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TheFarmingFoundationApp />
    </ErrorBoundary>
  );
}
