'use client';

import React from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="bg-[#0b0c0e] text-white flex items-center justify-center min-h-screen font-mono text-xs">
        <div className="p-6 rounded-xl border border-rose-500/30 bg-rose-950/20 max-w-md text-center space-y-3">
          <h2 className="text-sm font-bold text-rose-400">Something went wrong!</h2>
          <p className="text-[11px] text-zinc-400">{error.message || 'An unexpected error occurred.'}</p>
          <button
            onClick={() => reset()}
            className="px-3 py-1.5 rounded-lg bg-zinc-800 border border-white/10 text-white hover:bg-zinc-700"
          >
            Try Again
          </button>
        </div>
      </body>
    </html>
  );
}
