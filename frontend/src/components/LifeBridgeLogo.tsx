import React from 'react';

export function LifeBridgeLogo({ className = 'h-9 w-9', showText = true }: { className?: string; showText?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="#0F766E" />
        <path d="M14 41C20 25 44 25 50 41" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
        <path d="M12 44H52" stroke="#0891B2" strokeWidth="4" strokeLinecap="round" />
        <path
          d="M32 27C32 27 25 22 25 17.5C25 14.5 27.5 12.5 30 12.5C31.3 12.5 32 13.5 32 13.5C32 13.5 32.7 12.5 34 12.5C36.5 12.5 39 14.5 39 17.5C39 22 32 27 32 27Z"
          fill="#EF4444"
        />
      </svg>
      {showText && (
        <div className="leading-tight">
          <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
            Life<span className="text-[#0F766E] dark:text-teal-400">Bridge</span>
          </span>
          <span className="block text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Organ Donor Network
          </span>
        </div>
      )}
    </div>
  );
}
