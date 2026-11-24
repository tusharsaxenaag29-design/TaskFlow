import React from 'react';

export default function Skeleton({ className = '', lines = 1 }) {
  return (
    <div className="animate-pulse space-y-2">
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className={`bg-slate-200 dark:bg-slate-800 rounded ${className || 'h-4 w-full'}`}
        />
      ))}
    </div>
  );
}
