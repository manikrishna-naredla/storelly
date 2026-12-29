import React from 'react';

/**
 * Calm thin top progress bar & spinner surface — eliminates jarring gray pulsing skeleton flashes
 */
export const SmoothTopProgressBar: React.FC = () => (
  <div className="fixed top-0 inset-x-0 z-[100] h-1 bg-[#E8F3EB] overflow-hidden pointer-events-none">
    <div
      className="h-full w-1/3 bg-[#14532D] rounded-full animate-pulse"
      style={{
        animation: 'pagebeeSlideBar 1.1s ease-in-out infinite',
      }}
    />
    <style>{`
      @keyframes pagebeeSlideBar {
        0% { transform: translateX(-100%); }
        100% { transform: translateX(350%); }
      }
    `}</style>
  </div>
);

export const DashboardSkeleton = ({ count: _count = 3, type: _type = 'card' }: { count?: number; type?: 'card' | 'list' }) => {
  return (
    <div className="w-full py-12 flex flex-col items-center justify-center gap-3 select-none">
      <div className="w-7 h-7 rounded-full border-2 border-[#DCE8DF] border-t-[#14532D] animate-spin" />
    </div>
  );
};

/**
 * Clean, zero-skeleton loader for cold public page visits (no gray pulsing boxes)
 */
export const PublicPageSkeleton: React.FC = () => (
  <div className="min-h-screen w-full bg-[#F6FAF7] flex flex-col items-center justify-center relative select-none">
    <SmoothTopProgressBar />
    <div className="w-8 h-8 rounded-full border-[2.5px] border-[#DCE8DF] border-t-[#14532D] animate-spin" />
  </div>
);

/**
 * Clean, zero-skeleton loader for Owner Dashboard shell
 */
export const DashboardShellSkeleton: React.FC = () => (
  <div className="min-h-screen w-full bg-[#F6FAF7] flex flex-col items-center justify-center relative select-none">
    <SmoothTopProgressBar />
    <div className="w-8 h-8 rounded-full border-[2.5px] border-[#DCE8DF] border-t-[#14532D] animate-spin" />
  </div>
);

/**
 * Clean, zero-skeleton loader for Master Admin panel
 */
export const AdminPageSkeleton: React.FC = () => (
  <div className="min-h-screen w-full bg-[#F6FAF7] flex flex-col items-center justify-center relative select-none">
    <SmoothTopProgressBar />
    <div className="w-8 h-8 rounded-full border-[2.5px] border-[#DCE8DF] border-t-[#14532D] animate-spin" />
  </div>
);
