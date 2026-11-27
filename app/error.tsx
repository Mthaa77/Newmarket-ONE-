'use client';

import React, { useEffect } from 'react';
import { RefreshCw } from 'lucide-react';

export default function AppErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const isChunkError =
    error?.name === 'ChunkLoadError' ||
    /Loading chunk .* failed|Failed to fetch dynamically imported module/i.test(
      error?.message ?? ''
    );

  useEffect(() => {
    if (!isChunkError || typeof window === 'undefined') return;
    const key = 'newmarket_one_chunk_reload_at';
    const last = Number(window.sessionStorage.getItem(key) || '0');
    if (Date.now() - last > 15_000) {
      window.sessionStorage.setItem(key, String(Date.now()));
      window.location.reload();
    }
  }, [isChunkError]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-[20px] border border-[#DCE4EC] dark:border-[#24364C] bg-white dark:bg-[#121E2D] p-6 text-center space-y-4 shadow-lg">
        <h2 className="text-lg font-semibold text-[#14283C] dark:text-[#F7F0E5]">
          {isChunkError ? 'Workspace Refresh Needed' : 'Something went wrong'}
        </h2>
        <p className="text-xs text-[#475569] dark:text-[#9FB0C4] leading-relaxed">
          {isChunkError
            ? 'A new version of the workspace bundle became available while loading this view. Reload to sync the latest assets.'
            : error?.message || 'An unexpected interface error occurred.'}
        </p>
        <div className="flex items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              if (isChunkError && typeof window !== 'undefined') {
                window.location.reload();
              } else {
                reset();
              }
            }}
            className="inline-flex items-center gap-2 rounded-[11px] bg-[#D2B17C] px-4 py-2 text-xs font-semibold text-[#0B1523] hover:bg-[#E0C394] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isChunkError ? 'Reload Workspace' : 'Try Again'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
