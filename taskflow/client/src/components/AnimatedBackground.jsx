import React from 'react';

export default function AnimatedBackground({ variant = 'app' }) {
  const isAuth = variant === 'auth';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
    >
      {/* Subtle radial dot grid on auth pages */}
      {isAuth && (
        <div
          className="absolute inset-0 opacity-[0.35] dark:opacity-[0.18]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgb(148 163 184 / 0.45) 1px, transparent 0)',
            backgroundSize: '24px 24px'
          }}
        />
      )}

      {/* Top-left indigo/violet ambient orb */}
      <div
        className={`animate-blob-slow absolute -top-32 -left-24 rounded-full blur-3xl ${
          isAuth
            ? 'w-[28rem] h-[28rem] bg-indigo-400/30 dark:bg-indigo-600/25'
            : 'w-[26rem] h-[26rem] bg-indigo-400/15 dark:bg-indigo-600/12'
        }`}
      />

      {/* Top-right sky/cyan ambient orb */}
      <div
        className={`animate-blob-reverse absolute top-1/4 -right-28 rounded-full blur-3xl ${
          isAuth
            ? 'w-[26rem] h-[26rem] bg-sky-400/25 dark:bg-sky-500/20'
            : 'w-[24rem] h-[24rem] bg-sky-400/12 dark:bg-sky-500/10'
        }`}
      />

      {/* Bottom-center violet/fuchsia ambient orb */}
      <div
        className={`animate-blob-float absolute -bottom-36 left-1/3 rounded-full blur-3xl ${
          isAuth
            ? 'w-[30rem] h-[30rem] bg-violet-400/25 dark:bg-violet-600/20'
            : 'w-[26rem] h-[26rem] bg-violet-400/12 dark:bg-violet-600/10'
        }`}
      />
    </div>
  );
}
