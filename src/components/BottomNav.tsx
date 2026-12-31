import { Bookmark, Home, Plus, Search, User } from 'lucide-react';
import type { AppRoute } from '../types';

interface BottomNavProps {
  activePage: AppRoute['page'];
  onNavigate: (route: AppRoute) => void;
}

export function BottomNav({ activePage, onNavigate }: BottomNavProps) {
  const navBtn = (
    page: AppRoute['page'],
    label: string,
    Icon: typeof Home,
    isActive: boolean,
  ) => (
    <button
      key={page}
      type="button"
      onClick={() => onNavigate({ page } as AppRoute)}
      aria-label={label}
      aria-current={isActive ? 'page' : undefined}
      className={`group flex min-h-[44px] min-w-[44px] flex-col items-center justify-center rounded-full px-3 py-1.5 transition duration-200 ${
        isActive
          ? 'text-[#1A1A1A]'
          : 'text-[#6B6B6B] hover:text-[#1A1A1A]'
      }`}
    >
      <Icon
        className={`h-5 w-5 transition-transform duration-150 group-active:scale-95 ${
          isActive ? 'stroke-[2.3]' : 'stroke-[1.75]'
        }`}
      />
      <span
        className={`mt-0.5 text-[10px] leading-none whitespace-nowrap ${
          isActive ? 'font-bold' : 'font-medium'
        }`}
      >
        {label}
      </span>
    </button>
  );

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-50 mx-auto mb-4 flex w-[calc(100%-2rem)] max-w-md items-center justify-between rounded-full border border-[#ECEAE4] bg-white/90 px-3 py-1.5 shadow-lg shadow-black/[0.08] backdrop-blur-md md:hidden"
    >
      {navBtn('home', 'Home', Home, activePage === 'home' || activePage === 'detail')}
      {navBtn('explore', 'Explore', Search, activePage === 'explore')}

      <button
        type="button"
        onClick={() => onNavigate({ page: 'write' })}
        aria-label="Write a post"
        className="mx-1 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E05A47] text-white shadow-md shadow-[#E05A47]/30 transition duration-200 hover:bg-[#C94A38] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E05A47]"
      >
        <Plus className="h-6 w-6 stroke-[2.25]" />
      </button>

      {navBtn('saved', 'Saved', Bookmark, activePage === 'saved')}
      {navBtn('profile', 'Profile', User, activePage === 'profile')}
    </nav>
  );
}
