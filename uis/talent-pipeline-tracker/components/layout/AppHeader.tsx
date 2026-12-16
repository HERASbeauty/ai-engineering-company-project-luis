import Link from 'next/link';
import { Suspense } from 'react';
import { ActiveMainNav } from './ActiveMainNav';
import { MainNav } from './MainNav';

export const AppHeader = () => (
  <header className="bg-midnight text-white">
    <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
      <Link href="/" className="flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-signal font-display text-lg font-bold">T</span>
        <span className="leading-tight">
          <span className="block font-display text-lg font-semibold">
            Track<span className="text-flow">Flow</span> Talent
          </span>
          <span className="block text-xs text-steel">People &amp; Talent · Pipeline de selección</span>
        </span>
      </Link>
      <Suspense fallback={<MainNav />}>
        <ActiveMainNav />
      </Suspense>
    </div>
  </header>
);
