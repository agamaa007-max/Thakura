import React from 'react';

export function BrandLogo({ dark = false, size = 'md' }) {
  const iconSize = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg className={iconSize} viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <rect width="36" height="36" rx="9" fill={dark ? '#FFFFFF' : '#142D4E'} />
        <path
          d="M9 11.5H27V15.5H20.2V26H15.8V15.5H9V11.5Z"
          fill={dark ? '#142D4E' : '#FFFFFF'}
        />
        <circle cx="25.5" cy="24" r="3.5" fill="#176B52" />
      </svg>
      <span
        className={`${textSize} font-bold tracking-tight ${
          dark ? 'text-white' : 'text-navy'
        }`}
      >
        Thakura
      </span>
    </span>
  );
}
