import { Loader2, Mail, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { isFirebaseConfigured } from '../firebase';
import {
  registerWithEmail,
  signInAsDemoAuthor,
  signInWithEmail,
  signInWithGoogle,
} from '../services/dataService';
import type { UserProfile } from '../types';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (user: UserProfile, notice?: string) => void;
}

export function AuthModal({ open, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      const user = await signInWithGoogle();
      onSuccess(user, `Welcome back, ${user.displayName}.`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in was cancelled.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'signin') {
        const res = await signInWithEmail(email, password);
        onSuccess(res.user, `Signed in as ${res.user.displayName}.`);
      } else {
        const res = await registerWithEmail(displayName, email, password);
        onSuccess(res.user, `Welcome to The Farming Foundation, ${res.user.displayName}.`);
      }
      setDisplayName('');
      setEmail('');
      setPassword('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = () => {
    const user = signInAsDemoAuthor();
    onSuccess(user, `Signed in as ${user.displayName} (demo account).`);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-in w-full max-w-sm overflow-hidden rounded-3xl border border-[#ECEAE4] bg-white p-5 shadow-2xl shadow-black/15">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <img
              src="https://i.postimg.cc/Vkwq16n4/Gemini-Generated-Image-a7ac6cf55f866d01.png"
              alt="The Farming Foundation"
              className="mb-2 aspect-[16/9] h-auto w-full max-w-[120px] rounded-xl object-contain object-left"
            />
            <h2
              id="auth-modal-title"
              className="font-serif text-2xl font-bold text-[#1A1A1A]"
            >
              {mode === 'signin' ? 'Welcome back' : 'Join The Farming Foundation'}
            </h2>
            <p className="mt-1 text-sm text-[#6B6B6B]">
              {mode === 'signin'
                ? 'Please log in or create an account first to continue.'
                : 'Create an account first to write, like, comment, save, and report.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#6B6B6B] transition hover:bg-[#F9F8F6] hover:text-[#1A1A1A]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 flex rounded-full bg-[#F2F0EB] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError('');
            }}
            className={`flex-1 rounded-full py-2 text-xs font-semibold transition ${
              mode === 'signin'
                ? 'bg-white text-[#1A1A1A] shadow-sm'
                : 'text-[#6B6B6B] hover:text-[#1A1A1A]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`flex-1 rounded-full py-2 text-xs font-semibold transition ${
              mode === 'signup'
                ? 'bg-white text-[#1A1A1A] shadow-sm'
                : 'text-[#6B6B6B] hover:text-[#1A1A1A]'
            }`}
          >
            Create Account
          </button>
        </div>

        {isFirebaseConfigured && (
          <>
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogle}
              className="flex w-full items-center justify-center gap-2.5 rounded-full border border-[#E5E2DB] bg-white px-4 py-2.5 text-sm font-semibold text-[#1A1A1A] transition hover:bg-[#F9F8F6] disabled:opacity-60"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1Z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="my-3 flex items-center gap-3 text-xs text-[#6B6B6B]">
              <span className="h-px flex-1 bg-[#ECEAE4]" />
              <span>or with email</span>
              <span className="h-px flex-1 bg-[#ECEAE4]" />
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'signup' && (
            <div>
              <label
                htmlFor="auth-name"
                className="mb-1 block text-xs font-semibold text-[#1A1A1A]"
              >
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Clara Bennett"
                className="w-full rounded-2xl border border-[#ECEAE4] bg-[#F9F8F6] px-4 py-2 text-sm text-[#1A1A1A] placeholder:text-[#8E8A82] focus:border-[#E05A47] focus:bg-white focus:outline-none"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="mb-1 block text-xs font-semibold text-[#1A1A1A]"
            >
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-2xl border border-[#ECEAE4] bg-[#F9F8F6] px-4 py-2 text-sm text-[#1A1A1A] placeholder:text-[#8E8A82] focus:border-[#E05A47] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="mb-1 block text-xs font-semibold text-[#1A1A1A]"
            >
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full rounded-2xl border border-[#ECEAE4] bg-[#F9F8F6] px-4 py-2 text-sm text-[#1A1A1A] placeholder:text-[#8E8A82] focus:border-[#E05A47] focus:bg-white focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-2xl bg-[#E05A47]/10 px-3.5 py-2.5 text-xs font-medium text-[#B53D2C]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1A1A1A] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#333333] disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Mail className="h-4 w-4" />
            )}
            {mode === 'signin' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="mt-4 border-t border-[#ECEAE4] pt-4 text-center">
          <button
            type="button"
            onClick={handleDemo}
            className="text-xs font-semibold text-[#E05A47] transition hover:text-[#C94A38]"
          >
            Try demo writer account (Clara Bennett)
          </button>
        </div>
      </div>
    </div>
  );
}
