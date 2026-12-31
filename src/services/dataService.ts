import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  updateProfile,
  setPersistence,
  browserLocalPersistence,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
  storage,
  testConnection,
} from '../firebase';
import { SEED_COMMENTS, SEED_POSTS, SEED_REPORTS, SEED_USERS } from '../data/seedData';
import type {
  BlogComment,
  BlogPost,
  PostCategory,
  PostReport,
  PostStatus,
  UserProfile,
} from '../types';
import { buildExcerptFallback, estimateReadTime, sanitizeImageUrl } from '../utils/blogLogic';

const STORAGE_KEYS = {
  posts: 'tff_posts_v1',
  users: 'tff_users_v1',
  comments: 'tff_comments_v1',
  reports: 'tff_reports_v1',
  likes: 'tff_likes_v1', // Record<uid, string[]>
  views: 'tff_views_v1', // Record<viewerId, string[]>
  sessionUserId: 'tff_session_uid_v1',
  activeDraft: 'tff_editor_draft_v1',
  demoPasswords: 'tff_demo_passwords_v1',
} as const;

const ADMIN_EMAIL_FALLBACK = 'admin@blog.com';
const ADMIN_PASS_FALLBACK = 'admin123';
const BOOTSTRAPPED_ADMIN_EMAIL = 'grandszaheer01@gmail.com';

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn('localStorage write failed:', err);
  }
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function ensureSeeded(): void {
  if (!window.localStorage.getItem(STORAGE_KEYS.users)) {
    safeWriteJson(STORAGE_KEYS.users, SEED_USERS);
  }
  if (!window.localStorage.getItem(STORAGE_KEYS.posts)) {
    safeWriteJson(STORAGE_KEYS.posts, SEED_POSTS);
  }
  if (!window.localStorage.getItem(STORAGE_KEYS.comments)) {
    safeWriteJson(STORAGE_KEYS.comments, SEED_COMMENTS);
  }
  if (!window.localStorage.getItem(STORAGE_KEYS.reports)) {
    safeWriteJson(STORAGE_KEYS.reports, SEED_REPORTS);
  }
  if (!window.localStorage.getItem(STORAGE_KEYS.likes)) {
    safeWriteJson(STORAGE_KEYS.likes, {
      user_clara: ['post_focused_tech', 'post_kyoto_craft'],
    });
  }
}

export interface EditorDraft {
  editPostId?: string;
  title: string;
  excerpt: string;
  content: string;
  category: PostCategory;
  tags: string[];
  coverImage: string;
  updatedAt: string;
}

export function loadEditorDraft(): EditorDraft | null {
  return safeReadJson<EditorDraft | null>(STORAGE_KEYS.activeDraft, null);
}

export function saveEditorDraft(draft: EditorDraft | null): void {
  if (!draft) {
    window.localStorage.removeItem(STORAGE_KEYS.activeDraft);
    return;
  }
  safeWriteJson(STORAGE_KEYS.activeDraft, draft);
}

// Local repository getters
export function getLocalUsers(): UserProfile[] {
  ensureSeeded();
  return safeReadJson<UserProfile[]>(STORAGE_KEYS.users, SEED_USERS);
}

export function getLocalPosts(): BlogPost[] {
  ensureSeeded();
  return safeReadJson<BlogPost[]>(STORAGE_KEYS.posts, SEED_POSTS);
}

export function getLocalComments(postId?: string): BlogComment[] {
  ensureSeeded();
  const all = safeReadJson<BlogComment[]>(STORAGE_KEYS.comments, SEED_COMMENTS);
  return postId ? all.filter((c) => c.postId === postId) : all;
}

export function getLocalReports(): PostReport[] {
  ensureSeeded();
  return safeReadJson<PostReport[]>(STORAGE_KEYS.reports, SEED_REPORTS);
}

export function getLikedPostIdsForUser(uid: string | null): string[] {
  if (!uid) return [];
  ensureSeeded();
  const map = safeReadJson<Record<string, string[]>>(STORAGE_KEYS.likes, {});
  return map[uid] ?? [];
}

function setLikedPostIdsForUser(uid: string, ids: string[]): void {
  const map = safeReadJson<Record<string, string[]>>(STORAGE_KEYS.likes, {});
  map[uid] = ids;
  safeWriteJson(STORAGE_KEYS.likes, map);
}

export function getSessionUser(): UserProfile | null {
  ensureSeeded();
  const uid = window.localStorage.getItem(STORAGE_KEYS.sessionUserId);
  if (!uid) return null;
  const users = getLocalUsers();
  return users.find((u) => u.uid === uid) ?? null;
}

export function setSessionUserId(uid: string | null): void {
  if (uid) {
    window.localStorage.setItem(STORAGE_KEYS.sessionUserId, uid);
  } else {
    window.localStorage.removeItem(STORAGE_KEYS.sessionUserId);
  }
}

export async function initializeDataLayer(): Promise<{
  firebaseReady: boolean;
  posts: BlogPost[];
  users: UserProfile[];
  reports: PostReport[];
}> {
  ensureSeeded();
  // A denied optional test document must not disable all Firestore reads.
  // Firebase is usable as soon as the SDK initialized; individual reads below
  // handle their own security-rule failures.
  let firebaseReady = Boolean(isFirebaseConfigured && db);
  console.info('[The Farming Foundation data] initialize', {
    firebaseConfigured: isFirebaseConfigured,
    firestoreReady: Boolean(db),
    authUser: auth?.currentUser?.uid ?? null,
    authEmail: auth?.currentUser?.email ?? null,
    emailVerified: auth?.currentUser?.emailVerified ?? null,
  });
  if (firebaseReady && db) {
    void testConnection();
    const firebaseUser = auth?.currentUser;
    if (firebaseUser) {
      await (async () => {
        try {
          const profileRef = doc(db, 'publicProfiles', firebaseUser.uid);
          const existingProfile = await getDoc(profileRef);
          if (!existingProfile.exists()) {
            await setDoc(profileRef, {
              uid: firebaseUser.uid,
              displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Reader',
              email: firebaseUser.email || '',
              photoURL: firebaseUser.photoURL || '',
              bio: 'Writer and reader at The Farming Foundation.',
              createdAt: new Date().toISOString(),
            });
            console.info('[The Farming Foundation data] created missing public profile', { uid: firebaseUser.uid });
          } else if (!(existingProfile.data() as { email?: string }).email && firebaseUser.email) {
            await updateDoc(profileRef, { email: firebaseUser.email.slice(0, 160) });
            console.info('[The Farming Foundation data] added missing public profile email', { uid: firebaseUser.uid });
          }
        } catch (error) {
          console.error('[The Farming Foundation data] public profile auto-create failed', error);
        }
      })();
    }
  }
  const posts = getLocalPosts();
  const users = getLocalUsers();
  const reports = getLocalReports();

  // Opportunistically merge public published posts from Firestore if available
  if (firebaseReady && db) {
    try {
      const q = query(
        collection(db, 'posts'),
        where('status', 'in', ['published', 'pending']),
        limit(50),
      );
      const snap = await getDocs(q);
      console.info('[The Farming Foundation data] published posts read', { count: snap.size });
      if (!snap.empty) {
        const remote = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BlogPost, 'id'>) }));
        const map = new Map<string, BlogPost>();
        for (const p of posts) map.set(p.id, p);
        for (const r of remote) map.set(r.id, r);
        const merged = [...map.values()];
        safeWriteJson(STORAGE_KEYS.posts, merged);
      }
    } catch (error) {
      console.error('[The Farming Foundation data] published posts read failed', error);
      // Quietly continue with local seed dataset when rules/network restrict guest read
    }

    // Admin/user management needs the complete user directory, not only users
    // who have signed in on this browser. Merge Firestore profiles into the
    // local cache when the collection is readable.
    try {
      const usersSnap = await getDocs(collection(db, 'users'));
      console.info('[The Farming Foundation data] private users read', { count: usersSnap.size });
      if (!usersSnap.empty) {
        const remoteUsers = usersSnap.docs.map((d) => ({
          uid: d.id,
          ...(d.data() as Omit<UserProfile, 'uid'>),
        }));
        const userMap = new Map<string, UserProfile>();
        for (const user of users) userMap.set(user.uid, user);
        for (const user of remoteUsers) userMap.set(user.uid, user);
        const mergedUsers = [...userMap.values()];
        safeWriteJson(STORAGE_KEYS.users, mergedUsers);
        return { firebaseReady, posts: getLocalPosts(), users: mergedUsers, reports };
      }
    } catch (error) {
      console.error('[The Farming Foundation data] private users read failed', error);
      // The local demo admin is not a Firebase-authenticated admin, so the
      // private users collection can be denied. Public profiles still expose
      // every registered author's identity and let the admin directory show
      // the full account list in local/staging mode.
      try {
        const profilesSnap = await getDocs(collection(db, 'publicProfiles'));
        console.info('[The Farming Foundation data] public profiles read', { count: profilesSnap.size });
        if (!profilesSnap.empty) {
          const profileUsers: UserProfile[] = profilesSnap.docs.map((d) => {
            const data = d.data() as Partial<UserProfile>;
            return {
              uid: data.uid || d.id,
              displayName: data.displayName || 'Reader',
              email: data.email || '',
              photoURL: data.photoURL || '',
              bio: data.bio || '',
              role: data.role === 'admin' ? 'admin' : 'user',
              isBanned: Boolean(data.isBanned),
              savedPostIds: data.savedPostIds || [],
              createdAt: data.createdAt || new Date().toISOString(),
              updatedAt: data.updatedAt,
            };
          });
          const userMap = new Map<string, UserProfile>();
          for (const user of users) userMap.set(user.uid, user);
          for (const user of profileUsers) userMap.set(user.uid, user);
          const mergedUsers = [...userMap.values()];
          safeWriteJson(STORAGE_KEYS.users, mergedUsers);
          return { firebaseReady, posts: getLocalPosts(), users: mergedUsers, reports };
        }
      } catch (error) {
        console.error('[The Farming Foundation data] public profiles read failed', error);
        // Keep local users available when both directory reads are restricted.
      }
    }
  }

  return { firebaseReady, posts, users, reports };
}

function isUsingLiveFirebaseUser(user: UserProfile | null): boolean {
  return Boolean(isFirebaseConfigured && db && auth?.currentUser && user?.uid === auth.currentUser.uid);
}

// Auth actions
export async function signInWithGoogle(): Promise<UserProfile> {
  ensureSeeded();
  console.info('[The Farming Foundation auth] Google sign-in started', {
    firebaseConfigured: isFirebaseConfigured,
    authAvailable: Boolean(auth),
    currentUser: auth?.currentUser?.email ?? null,
  });
  if (isFirebaseConfigured && auth) {
    await setPersistence(auth, browserLocalPersistence);
    console.info('[The Farming Foundation auth] persistence set to local');
    // Popup keeps the signed-in user in the same app lifecycle. Redirect is
    // only used as a fallback for browsers that block popups.
    const useRedirectAuth = false;
    if (useRedirectAuth) {
      await signInWithRedirect(auth, googleProvider);
      throw new Error('Redirecting to Google sign-in...');
    }
    // Some embedded previews do not expose window.open, so use the redirect
    // flow instead of letting Firebase's popup implementation crash.
    if (typeof window !== 'undefined' && typeof window.open !== 'function') {
      await signInWithRedirect(auth, googleProvider);
      throw new Error('Redirecting to Google sign-in...');
    }
    let credential;
    try {
      console.info('[The Farming Foundation auth] opening Google popup');
      credential = await signInWithPopup(auth, googleProvider);
      console.info('[The Farming Foundation auth] popup success', { email: credential.user.email });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error('[The Farming Foundation auth] popup failed', error);
      if (message.includes('window.open') || message.includes('popup')) {
        console.info('[The Farming Foundation auth] switching to redirect');
        await signInWithRedirect(auth, googleProvider);
        throw new Error('Redirecting to Google sign-in...');
      }
      throw error;
    }
    const fUser = credential.user;
    console.info('[The Farming Foundation auth] Firebase user received', {
      uid: fUser.uid,
      email: fUser.email,
      emailVerified: fUser.emailVerified,
    });
    const isAdminEmail =
      fUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

    let profile: UserProfile = {
      uid: fUser.uid,
      displayName: fUser.displayName || fUser.email?.split('@')[0] || 'Reader',
      email: fUser.email || '',
      photoURL: fUser.photoURL || '',
      bio: 'Writer and reader at The Farming Foundation.',
      role: isAdminEmail ? 'admin' : 'user',
      isBanned: false,
      savedPostIds: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (db) {
      try {
        const userDocRef = doc(db, 'users', fUser.uid);
        const existingSnap = await getDoc(userDocRef);
        if (existingSnap.exists()) {
          const data = existingSnap.data() as UserProfile;
          profile = {
            ...data,
            uid: fUser.uid,
            role: isAdminEmail ? 'admin' : data.role,
          };
        } else {
          await setDoc(userDocRef, {
            uid: profile.uid,
            displayName: profile.displayName.slice(0, 80),
            email: profile.email.slice(0, 160),
            photoURL: profile.photoURL.slice(0, 500),
            bio: profile.bio.slice(0, 320),
            role: 'user',
            isBanned: false,
            savedPostIds: [],
            createdAt: profile.createdAt,
            updatedAt: profile.updatedAt,
          });
        }
      } catch (err) {
        console.warn('Firestore private profile sync skipped:', err);
      }
      // Keep public author-directory creation independent from the private
      // user document. A local/demo admin may not have permission to read the
      // private collection, but every signed-in author can create this profile.
      try {
        await setDoc(doc(db, 'publicProfiles', fUser.uid), {
          uid: profile.uid,
          displayName: profile.displayName.slice(0, 80),
          email: profile.email.slice(0, 160),
          photoURL: profile.photoURL.slice(0, 500),
          bio: profile.bio.slice(0, 320),
          createdAt: profile.createdAt,
        });
      } catch (err) {
        console.warn('Firestore public profile sync skipped:', err);
      }
    }

    const users = getLocalUsers().filter((u) => u.uid !== profile.uid);
    safeWriteJson(STORAGE_KEYS.users, [profile, ...users]);
    setSessionUserId(profile.uid);
    return profile;
  }

  throw new Error('Google Sign-In requires Firebase Auth configuration.');
}

export async function signInWithEmail(
  emailRaw: string,
  password: string,
): Promise<{ user: UserProfile; mode: 'firebase' | 'local' }> {
  ensureSeeded();
  const email = emailRaw.trim().toLowerCase();
  if (!email || !password) {
    throw new Error('Please enter both your email and password.');
  }

  // Dedicated local demo admin login requested by user
  // Keep the local editorial account available even when Firebase is configured.
  // This is useful for the admin console in local/staging environments where
  // the demo credentials are intentionally independent from Firebase Auth.
  if (email === ADMIN_EMAIL_FALLBACK && password === ADMIN_PASS_FALLBACK) {
    const users = getLocalUsers();
    let adminUser = users.find((u) => u.email.toLowerCase() === ADMIN_EMAIL_FALLBACK);
    if (!adminUser) {
      adminUser = SEED_USERS.find((u) => u.role === 'admin')!;
      safeWriteJson(STORAGE_KEYS.users, [adminUser, ...users]);
    }
    setSessionUserId(adminUser.uid);
    return { user: adminUser, mode: 'local' };
  }

  // Local seeded account check
  const localUsers = getLocalUsers();
  const demoPasswords = safeReadJson<Record<string, string>>(STORAGE_KEYS.demoPasswords, {});
  const matchedLocal = localUsers.find((u) => u.email.toLowerCase() === email);
  if (!isFirebaseConfigured && matchedLocal && demoPasswords[email] && demoPasswords[email] === password) {
    setSessionUserId(matchedLocal.uid);
    return { user: matchedLocal, mode: 'local' };
  }

  // Try Firebase Email/Password auth
  if (isFirebaseConfigured && auth) {
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const fUser = cred.user;
      let profile: UserProfile = {
        uid: fUser.uid,
        displayName: fUser.displayName || email.split('@')[0],
        email: fUser.email || email,
        photoURL: fUser.photoURL || '',
        bio: 'Writer and reader at The Farming Foundation.',
        role:
          email === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
            ? 'admin'
            : 'user',
        isBanned: false,
        savedPostIds: [],
        createdAt: new Date().toISOString(),
      };
      if (db) {
        try {
          const snap = await getDoc(doc(db, 'users', fUser.uid));
          if (snap.exists()) {
            profile = snap.data() as UserProfile;
          }
        } catch {
          // ignore read error
        }
      }
      const rest = getLocalUsers().filter((u) => u.uid !== profile.uid);
      safeWriteJson(STORAGE_KEYS.users, [profile, ...rest]);
      setSessionUserId(profile.uid);
      return { user: profile, mode: 'firebase' };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/operation-not-allowed') {
        throw new Error(
          'Email/Password sign-in is not yet enabled in Firebase Console. Use Google Sign-In or create a local reader account.',
        );
      }
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        throw new Error('Incorrect email or password. Please check your credentials and try again.');
      }
      throw new Error(err instanceof Error ? err.message : 'Unable to sign in right now.');
    }
  }

  throw new Error('No account found with that email and password.');
}

export async function registerWithEmail(
  displayNameRaw: string,
  emailRaw: string,
  password: string,
): Promise<{ user: UserProfile; mode: 'firebase' | 'local' }> {
  ensureSeeded();
  const displayName = displayNameRaw.trim();
  const email = emailRaw.trim().toLowerCase();

  if (displayName.length < 2) {
    throw new Error('Please enter your name (at least 2 characters).');
  }
  if (!email.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }
  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  if (isFirebaseConfigured && auth) {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName });
      const newProfile: UserProfile = {
        uid: cred.user.uid,
        displayName,
        email,
        photoURL: '',
        bio: 'New writer and reader at The Farming Foundation.',
        role: 'user',
        isBanned: false,
        savedPostIds: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      if (db) {
        try {
          await setDoc(doc(db, 'users', newProfile.uid), newProfile);
          await setDoc(doc(db, 'publicProfiles', newProfile.uid), {
            uid: newProfile.uid,
            displayName: newProfile.displayName,
            photoURL: '',
            bio: newProfile.bio,
            createdAt: newProfile.createdAt,
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${newProfile.uid}`);
        }
      }
      const users = getLocalUsers().filter((u) => u.uid !== newProfile.uid);
      safeWriteJson(STORAGE_KEYS.users, [newProfile, ...users]);
      setSessionUserId(newProfile.uid);
      return { user: newProfile, mode: 'firebase' };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/email-already-in-use') {
        throw new Error('An account with this email already exists. Try signing in instead.');
      }
      if (code !== 'auth/operation-not-allowed') {
        throw new Error(err instanceof Error ? err.message : 'Could not create account.');
      }
      // Fall through cleanly to local reader account if Email/Password isn't enabled in Firebase console yet
    }
  }

  const users = getLocalUsers();
  if (users.some((u) => u.email.toLowerCase() === email)) {
    throw new Error('An account with this email already exists.');
  }
  const newUser: UserProfile = {
    uid: makeId('user'),
    displayName,
    email,
    photoURL: '',
    bio: 'New writer and reader at The Farming Foundation.',
    role: 'user',
    isBanned: false,
    savedPostIds: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  safeWriteJson(STORAGE_KEYS.users, [newUser, ...users]);
  const pw = safeReadJson<Record<string, string>>(STORAGE_KEYS.demoPasswords, {});
  pw[email] = password;
  safeWriteJson(STORAGE_KEYS.demoPasswords, pw);
  setSessionUserId(newUser.uid);
  return { user: newUser, mode: 'local' };
}

export async function signOutUser(): Promise<void> {
  if (isFirebaseConfigured && auth?.currentUser) {
    try {
      await firebaseSignOut(auth);
    } catch {
      // ignore sign-out network errors
    }
  }
  setSessionUserId(null);
}

export function signInAsDemoAuthor(): UserProfile {
  ensureSeeded();
  const users = getLocalUsers();
  const clara = users.find((u) => u.uid === 'user_clara') ?? SEED_USERS[0];
  setSessionUserId(clara.uid);
  return clara;
}

// Profile update
export async function updateUserProfile(
  user: UserProfile,
  patch: { displayName: string; bio: string; photoURL: string },
): Promise<UserProfile> {
  const cleanName = patch.displayName.trim().slice(0, 80);
  if (!cleanName) throw new Error('Display name cannot be empty.');
  const updated: UserProfile = {
    ...user,
    displayName: cleanName,
    bio: patch.bio.trim().slice(0, 320),
    photoURL: patch.photoURL && (sanitizeImageUrl(patch.photoURL) || patch.photoURL.startsWith('data:image/'))
      ? patch.photoURL
      : '',
    updatedAt: new Date().toISOString(),
  };

  if (isUsingLiveFirebaseUser(user) && db) {
    try {
      // Google-authenticated users may not have a users document yet.
      // Merge creates it when missing and preserves any existing fields.
      await setDoc(doc(db, 'users', user.uid), {
        displayName: updated.displayName,
        bio: updated.bio,
        photoURL: updated.photoURL.startsWith('data:') ? '' : updated.photoURL.slice(0, 500),
        updatedAt: updated.updatedAt,
      }, { merge: true });
      await setDoc(doc(db, 'publicProfiles', user.uid), {
        uid: updated.uid,
        displayName: updated.displayName,
        photoURL: updated.photoURL.startsWith('data:') ? '' : updated.photoURL.slice(0, 500),
        bio: updated.bio,
        createdAt: updated.createdAt,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  }

  const users = getLocalUsers().map((u) => (u.uid === updated.uid ? updated : u));
  safeWriteJson(STORAGE_KEYS.users, users);

  // Sync author display metadata on authored posts
  const posts = getLocalPosts().map((p) =>
    p.authorId === updated.uid
      ? {
          ...p,
          authorName: updated.displayName,
          authorBio: updated.bio,
          authorAvatar: updated.photoURL,
        }
      : p,
  );
  safeWriteJson(STORAGE_KEYS.posts, posts);

  return updated;
}

// Image upload (Firebase Storage or compressed data URL fallback)
export async function uploadCoverImage(file: File, userId: string): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (PNG, JPG, or WebP).');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image must be smaller than 5 MB.');
  }

  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined;
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined;
  if (cloudName && uploadPreset) {
    const form = new FormData();
    form.append('file', file);
    form.append('upload_preset', uploadPreset);
    form.append('folder', `the-farming-foundation/${userId}`);
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body: form,
    });
    if (!response.ok) {
      let detail = '';
      try {
        const errorBody = (await response.json()) as { error?: { message?: string } };
        detail = errorBody.error?.message || '';
      } catch {
        detail = await response.text().catch(() => '');
      }
      throw new Error(`Cloudinary upload failed (${response.status})${detail ? `: ${detail}` : '.'}`);
    }
    const data = (await response.json()) as { secure_url?: string };
    if (!data.secure_url) throw new Error('Cloudinary did not return an image URL.');
    return data.secure_url;
  }

  if (isFirebaseConfigured && storage && auth?.currentUser) {
    try {
      const path = `covers/${userId}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const ref = storageRef(storage, path);
      await uploadBytes(ref, file);
      return await getDownloadURL(ref);
    } catch (err) {
      console.warn('Storage upload unavailable, falling back to local preview:', err);
    }
  }

  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read selected image.'));
    };
    reader.onerror = () => reject(new Error('Could not read selected image.'));
    reader.readAsDataURL(file);
  });
}

export async function deleteCloudinaryImage(url: string): Promise<void> {
  if (!url.includes('res.cloudinary.com/')) return;
  const response = await fetch('/api/cloudinary-delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) });
  if (!response.ok) {
    const detail = await response.text();
    console.error('[The Farming Foundation] Cloudinary delete failed', { url, status: response.status, detail });
    throw new Error(`Cloudinary image deletion failed (${response.status}).`);
  }
  console.info('[The Farming Foundation] Cloudinary image deleted', { url });
}

// Post CRUD
export interface SavePostInput {
  editPostId?: string;
  title: string;
  excerpt: string;
  content: string;
  category: PostCategory;
  topic?: string;
  subTopic?: string;
  tags: string[];
  coverImage: string;
  status: Extract<PostStatus, 'draft' | 'pending'>;
}

export async function savePost(user: UserProfile, input: SavePostInput): Promise<BlogPost[]> {
  if (user.isBanned) {
    throw new Error('Your account is currently suspended from publishing or saving posts.');
  }
  const cleanTitle = input.title.trim().slice(0, 160);
  if (cleanTitle.length < 3) {
    throw new Error('Please enter a headline of at least 3 characters.');
  }
  const cleanContent = input.content.trim().slice(0, 50000);
  if (input.status === 'pending') {
    if (cleanTitle.length < 5) throw new Error('Please add a complete blog title before submitting.');
    if (input.excerpt.trim().length < 20) throw new Error('Please add a short excerpt before submitting.');
    if (cleanContent.length < 80) throw new Error('Please write a complete blog before submitting.');
    if (!input.topic) throw new Error('Please select a topic before submitting.');
    if (input.subTopic === undefined) throw new Error('Please select a sub-topic before submitting.');
  }

  const now = new Date().toISOString();
  const posts = getLocalPosts();
  const existing = input.editPostId ? posts.find((p) => p.id === input.editPostId) : undefined;
  console.info('[The Farming Foundation data] save post attempt', {
    postId: input.editPostId ?? '(new)',
    status: input.status,
    category: input.category,
    authorId: user.uid,
    firebaseAuthUid: auth?.currentUser?.uid ?? null,
    emailVerified: auth?.currentUser?.emailVerified ?? null,
  });
  // Any re-submission of an already published article must go through
  // moderation again before the edited version is considered live.
  const nextStatus: Extract<PostStatus, 'draft' | 'pending'> =
    existing?.status === 'published' && input.status !== 'pending'
      ? 'draft'
      : input.status;

  const post: BlogPost = {
    id: existing?.id ?? makeId('post'),
    title: cleanTitle,
    excerpt: (input.excerpt.trim() || buildExcerptFallback(cleanContent, cleanTitle)).slice(0, 360),
    content: cleanContent,
    category: input.category,
    topic: input.topic,
    subTopic: input.subTopic,
    tags: input.tags.slice(0, 8),
    coverImage: input.coverImage.startsWith('data:image/')
      ? input.coverImage
      : sanitizeImageUrl(input.coverImage),
    authorId: existing?.authorId ?? user.uid,
    authorName: existing?.authorName ?? user.displayName,
    authorAvatar: existing?.authorAvatar ?? user.photoURL,
    authorBio: existing?.authorBio ?? user.bio,
    readTime: estimateReadTime(cleanContent),
    status: nextStatus,
    views: existing?.views ?? 0,
    likesCount: existing?.likesCount ?? 0,
    commentsCount: existing?.commentsCount ?? 0,
    sharesCount: existing?.sharesCount ?? 0,
    savesCount: existing?.savesCount ?? 0,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  if (isUsingLiveFirebaseUser(user) && db && auth?.currentUser?.emailVerified) {
    try {
      const firestorePayload = {
        ...post,
        coverImage: post.coverImage.startsWith('data:')
          ? '/src/assets/images/cover_design_craft_1798627686906.jpg'
          : post.coverImage,
      };
      await setDoc(doc(db, 'posts', post.id), firestorePayload);
    } catch (err) {
      console.error('[The Farming Foundation data] Firestore savePost failed; kept locally', err, {
        postId: post.id,
        status: post.status,
        authorId: post.authorId,
        firebaseAuthUid: auth?.currentUser?.uid ?? null,
      });
    }
  }

  const next = existing
    ? posts.map((p) => (p.id === post.id ? post : p))
    : [post, ...posts];
  safeWriteJson(STORAGE_KEYS.posts, next);
  return next;
}

export async function deletePostById(
  postId: string,
  actingUser: UserProfile,
): Promise<BlogPost[]> {
  const existing = getLocalPosts().find((p) => p.id === postId);
  if (!existing) return getLocalPosts();
  if (actingUser.role !== 'admin' && existing.authorId !== actingUser.uid) {
    throw new Error('You can only delete your own posts.');
  }
  if (isUsingLiveFirebaseUser(actingUser) && db) {
    try {
      await deleteDoc(doc(db, 'posts', postId));
    } catch (err) {
      console.warn('Firestore delete skipped:', err);
    }
  }
  await deleteCloudinaryImage(existing.coverImage).catch((err) => console.warn('Cloudinary post image deletion skipped:', err));
  const nextPosts = getLocalPosts().filter((p) => p.id !== postId);
  safeWriteJson(STORAGE_KEYS.posts, nextPosts);

  const nextComments = getLocalComments().filter((c) => c.postId !== postId);
  safeWriteJson(STORAGE_KEYS.comments, nextComments);
  return nextPosts;
}

export async function updatePostStatus(
  postId: string,
  status: PostStatus,
  actingAdmin: UserProfile,
): Promise<BlogPost[]> {
  if (actingAdmin.role !== 'admin') {
    throw new Error('Only administrators can change moderation status.');
  }
  const now = new Date().toISOString();
  if (isUsingLiveFirebaseUser(actingAdmin) && db) {
    try {
      await updateDoc(doc(db, 'posts', postId), { status, updatedAt: now });
    } catch (err) {
      console.warn('Firestore status update skipped:', err);
    }
  }
  const next = getLocalPosts().map((p) =>
    p.id === postId ? { ...p, status, updatedAt: now } : p,
  );
  safeWriteJson(STORAGE_KEYS.posts, next);
  return next;
}

export async function incrementPostView(postId: string): Promise<BlogPost[]> {
  const viewerKey = getSessionUser()?.uid ?? getAnonymousViewerId();
  const viewed = safeReadJson<Record<string, string[]>>(STORAGE_KEYS.views, {});
  if ((viewed[viewerKey] ?? []).includes(postId)) return getLocalPosts();
  viewed[viewerKey] = [...(viewed[viewerKey] ?? []), postId];
  safeWriteJson(STORAGE_KEYS.views, viewed);

  const next = getLocalPosts().map((p) =>
    p.id === postId ? { ...p, views: (p.views || 0) + 1 } : p,
  );
  safeWriteJson(STORAGE_KEYS.posts, next);

  if (isFirebaseConfigured && db && auth?.currentUser) {
    try {
      await updateDoc(doc(db, 'posts', postId), { views: increment(1) });
    } catch {
      // ignore if guest/local post
    }
  }
  return next;
}

function getAnonymousViewerId(): string {
  const key = 'tff_anonymous_viewer_v1';
  let id = window.localStorage.getItem(key);
  if (!id) {
    id = `guest_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`;
    window.localStorage.setItem(key, id);
  }
  return id;
}

export async function incrementPostShare(postId: string): Promise<BlogPost[]> {
  const next = getLocalPosts().map((p) =>
    p.id === postId ? { ...p, sharesCount: (p.sharesCount || 0) + 1 } : p,
  );
  safeWriteJson(STORAGE_KEYS.posts, next);

  if (isFirebaseConfigured && db && auth?.currentUser) {
    try {
      await updateDoc(doc(db, 'posts', postId), { sharesCount: increment(1) });
    } catch {
      // ignore
    }
  }
  return next;
}

export async function toggleLikePost(
  postId: string,
  user: UserProfile,
): Promise<{ posts: BlogPost[]; liked: boolean }> {
  const currentLikes = getLikedPostIdsForUser(user.uid);
  const alreadyLiked = currentLikes.includes(postId);
  const updatedLikes = alreadyLiked
    ? currentLikes.filter((id) => id !== postId)
    : [...currentLikes, postId];
  setLikedPostIdsForUser(user.uid, updatedLikes);

  const delta = alreadyLiked ? -1 : 1;
  const nextPosts = getLocalPosts().map((p) =>
    p.id === postId
      ? { ...p, likesCount: Math.max(0, (p.likesCount || 0) + delta) }
      : p,
  );
  safeWriteJson(STORAGE_KEYS.posts, nextPosts);

  if (isUsingLiveFirebaseUser(user) && db) {
    try {
      if (alreadyLiked) {
        await deleteDoc(doc(db, 'posts', postId, 'likes', user.uid));
      } else {
        await setDoc(doc(db, 'posts', postId, 'likes', user.uid), {
          userId: user.uid,
          createdAt: new Date().toISOString(),
        });
      }
      await updateDoc(doc(db, 'posts', postId), { likesCount: increment(delta) });
    } catch {
      // ignore if local-only seed post
    }
  }

  return { posts: nextPosts, liked: !alreadyLiked };
}

export async function toggleSavePost(
  postId: string,
  user: UserProfile,
): Promise<{ posts: BlogPost[]; user: UserProfile; saved: boolean }> {
  const savedSet = new Set(user.savedPostIds || []);
  const alreadySaved = savedSet.has(postId);
  if (alreadySaved) savedSet.delete(postId);
  else savedSet.add(postId);
  const nextSavedIds = [...savedSet];
  const updatedUser: UserProfile = {
    ...user,
    savedPostIds: nextSavedIds,
    updatedAt: new Date().toISOString(),
  };

  const users = getLocalUsers().map((u) => (u.uid === updatedUser.uid ? updatedUser : u));
  safeWriteJson(STORAGE_KEYS.users, users);

  const delta = alreadySaved ? -1 : 1;
  const nextPosts = getLocalPosts().map((p) =>
    p.id === postId
      ? { ...p, savesCount: Math.max(0, (p.savesCount || 0) + delta) }
      : p,
  );
  safeWriteJson(STORAGE_KEYS.posts, nextPosts);

  if (isUsingLiveFirebaseUser(user) && db) {
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        savedPostIds: nextSavedIds,
        updatedAt: updatedUser.updatedAt,
      });
      await updateDoc(doc(db, 'posts', postId), { savesCount: increment(delta) });
    } catch {
      // ignore if local seed post
    }
  }

  return { posts: nextPosts, user: updatedUser, saved: !alreadySaved };
}

// Comments
export async function addComment(
  postId: string,
  user: UserProfile,
  bodyRaw: string,
  parentId?: string,
): Promise<{ comments: BlogComment[]; posts: BlogPost[] }> {
  if (user.isBanned) {
    throw new Error('Your account is suspended from commenting.');
  }
  const body = bodyRaw.trim().slice(0, 1500);
  if (!body) throw new Error('Please write a comment before posting.');

  const comment: BlogComment = {
    id: makeId('cmt'),
    postId,
    parentId,
    authorId: user.uid,
    authorName: user.displayName,
    authorAvatar: user.photoURL,
    body,
    createdAt: new Date().toISOString(),
  };

  if (isUsingLiveFirebaseUser(user) && db && auth?.currentUser?.emailVerified) {
    try {
      await setDoc(doc(db, 'posts', postId, 'comments', comment.id), {
        ...comment,
        ...(parentId ? { parentId } : {}),
      });
      await updateDoc(doc(db, 'posts', postId), { commentsCount: increment(1) });
    } catch {
      // ignore for local seed posts
    }
  }

  const allComments = [comment, ...getLocalComments()];
  safeWriteJson(STORAGE_KEYS.comments, allComments);

  const nextPosts = getLocalPosts().map((p) =>
    p.id === postId ? { ...p, commentsCount: (p.commentsCount || 0) + 1 } : p,
  );
  safeWriteJson(STORAGE_KEYS.posts, nextPosts);

  return { comments: allComments, posts: nextPosts };
}

export async function deleteComment(
  postId: string,
  commentId: string,
  actingUser: UserProfile,
): Promise<{ comments: BlogComment[]; posts: BlogPost[] }> {
  const existing = getLocalComments();
  const target = existing.find((comment) => comment.id === commentId && comment.postId === postId);
  const post = getLocalPosts().find((item) => item.id === postId);
  if (!target) throw new Error('Comment not found.');
  if (
    actingUser.role !== 'admin' &&
    target.authorId !== actingUser.uid &&
    post?.authorId !== actingUser.uid
  ) {
    throw new Error('You can only delete your own comments or comments on your posts.');
  }
  if (isUsingLiveFirebaseUser(actingUser) && db) {
    try {
      await deleteDoc(doc(db, 'posts', postId, 'comments', commentId));
    } catch {
      // ignore
    }
  }

  const toRemove = new Set<string>([commentId]);
  for (const c of existing) {
    if (c.parentId === commentId) toRemove.add(c.id);
  }
  const remaining = existing.filter((c) => !toRemove.has(c.id));
  safeWriteJson(STORAGE_KEYS.comments, remaining);

  const nextPosts = getLocalPosts().map((p) =>
    p.id === postId
      ? { ...p, commentsCount: remaining.filter((c) => c.postId === postId).length }
      : p,
  );
  safeWriteJson(STORAGE_KEYS.posts, nextPosts);

  return { comments: remaining, posts: nextPosts };
}

// Reports
export async function submitReport(
  post: BlogPost,
  reporter: UserProfile,
  reason: string,
  details: string,
): Promise<PostReport[]> {
  const report: PostReport = {
    id: makeId('rep'),
    postId: post.id,
    postTitle: post.title,
    reporterId: reporter.uid,
    reporterName: reporter.displayName,
    reason: reason.slice(0, 120),
    details: details.trim().slice(0, 800),
    status: 'open',
    createdAt: new Date().toISOString(),
  };

  if (isUsingLiveFirebaseUser(reporter) && db) {
    try {
      await setDoc(doc(db, 'reports', report.id), report);
    } catch {
      // ignore if local seed post
    }
  }

  const next = [report, ...getLocalReports()];
  safeWriteJson(STORAGE_KEYS.reports, next);
  return next;
}

export async function updateReportStatus(
  reportId: string,
  status: PostReport['status'],
  actingAdmin: UserProfile,
): Promise<PostReport[]> {
  if (actingAdmin.role !== 'admin') throw new Error('Admin access required.');
  if (isUsingLiveFirebaseUser(actingAdmin) && db) {
    try {
      await updateDoc(doc(db, 'reports', reportId), { status });
    } catch {
      // ignore
    }
  }
  const next = getLocalReports().map((r) => (r.id === reportId ? { ...r, status } : r));
  safeWriteJson(STORAGE_KEYS.reports, next);
  return next;
}

export async function toggleUserBan(
  targetUid: string,
  actingAdmin: UserProfile,
): Promise<UserProfile[]> {
  if (actingAdmin.role !== 'admin') throw new Error('Admin access required.');
  if (targetUid === actingAdmin.uid) throw new Error('Administrators cannot ban themselves.');
  const users = getLocalUsers();
  const target = users.find((u) => u.uid === targetUid);
  if (!target) return users;
  const nextBanned = !target.isBanned;

  if (isUsingLiveFirebaseUser(actingAdmin) && db) {
    try {
      await updateDoc(doc(db, 'users', targetUid), {
        isBanned: nextBanned,
        updatedAt: new Date().toISOString(),
      });
    } catch {
      // ignore for local demo users
    }
  }

  const nextUsers = users.map((u) =>
    u.uid === targetUid ? { ...u, isBanned: nextBanned, updatedAt: new Date().toISOString() } : u,
  );
  safeWriteJson(STORAGE_KEYS.users, nextUsers);
  return nextUsers;
}
