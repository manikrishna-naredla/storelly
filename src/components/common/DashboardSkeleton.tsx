import React from 'react';

export const DashboardSkeleton = ({ count = 3, type = 'card' }: { count?: number; type?: 'card' | 'list' }) => {
  return (
    <div className={`grid gap-4 ${type === 'card' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'}`}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-[var(--card)] rounded-[var(--r16)] border border-[var(--border)] p-4 flex flex-col gap-3 relative animate-pulse shadow-[var(--shadow-xs)]"
        >
          {type === 'card' && <div className="h-40 sm:h-48 bg-[var(--bg)] rounded-[var(--r12)] w-full" />}
          <div className="space-y-2 pt-2">
            <div className="h-5 bg-[var(--bg)] rounded-[var(--r8)] w-3/4" />
            <div className="h-3 bg-[var(--bg)] rounded-[var(--r8)] w-1/2" />
          </div>
          <div className="flex items-center justify-between pt-4 mt-auto border-t border-[var(--border)]">
            <div className="h-6 bg-[var(--bg)] rounded-[var(--r8)] w-1/3" />
            <div className="h-8 bg-[var(--bg)] rounded-[var(--r8)] w-1/4" />
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * Instant pulse skeleton for public storefronts, bio pages, and standalone modules
 */
export const PublicPageSkeleton: React.FC = () => (
  <div className="min-h-screen w-full bg-[#F6FAF7] px-4 py-8 sm:py-12">
    <div className="max-w-2xl mx-auto space-y-6 animate-pulse">
      {/* Header / Profile Card Skeleton */}
      <div className="bg-white rounded-3xl border border-[#E2ECE5] p-6 shadow-xs flex flex-col items-center text-center gap-4">
        <div className="w-20 h-20 rounded-full bg-[#E8F3EB]" />
        <div className="h-6 w-44 rounded-lg bg-[#E8F3EB]" />
        <div className="h-3.5 w-64 max-w-full rounded-md bg-slate-100" />
        <div className="flex items-center gap-2 pt-1">
          <div className="h-9 w-28 rounded-xl bg-[#E8F3EB]" />
          <div className="h-9 w-28 rounded-xl bg-slate-100" />
        </div>
      </div>

      {/* Content Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[0, 1, 2, 3].map((idx) => (
          <div key={idx} className="bg-white rounded-2xl border border-[#E2ECE5] p-4 space-y-3 shadow-xs">
            <div className="h-32 rounded-xl bg-[#F6FAF7]" />
            <div className="h-4 w-3/4 rounded bg-[#E8F3EB]" />
            <div className="h-3 w-1/2 rounded bg-slate-100" />
          </div>
        ))}
      </div>
    </div>
  </div>
);

/**
 * Instant pulse skeleton for Owner Dashboard routes & tabs
 */
export const DashboardShellSkeleton: React.FC = () => (
  <div className="min-h-screen w-full bg-[#F6FAF7] flex">
    <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-[#E2ECE5] p-5 space-y-4 animate-pulse">
      <div className="h-9 w-32 rounded-xl bg-[#E8F3EB]" />
      <div className="space-y-2.5 pt-4">
        {Array.from({ length: 7 }).map((_, idx) => (
          <div key={idx} className="h-10 w-full rounded-xl bg-[#F6FAF7]" />
        ))}
      </div>
    </aside>
    <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6 animate-pulse">
      <div className="h-14 w-full rounded-2xl bg-white border border-[#E2ECE5]" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-24 rounded-2xl bg-white border border-[#E2ECE5]" />
        ))}
      </div>
      <DashboardSkeleton count={3} type="card" />
    </div>
  </div>
);

/**
 * Instant pulse skeleton for Master Admin panel
 */
export const AdminPageSkeleton: React.FC = () => (
  <div className="min-h-screen w-full bg-[#F6FAF7] p-4 sm:p-8 space-y-6 animate-pulse">
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="h-14 rounded-2xl bg-white border border-[#E2ECE5]" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-28 rounded-2xl bg-white border border-[#E2ECE5]" />
        ))}
      </div>
      <div className="h-80 rounded-2xl bg-white border border-[#E2ECE5]" />
    </div>
  </div>
);
