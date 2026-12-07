import React from 'react';
import { Loader2 } from 'lucide-react';

/**
 * Reusable loading indicator for asynchronous API requests.
 */
export default function LoadingSpinner({ message = 'Loading data...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-10 text-slate-500">
      <Loader2 className="h-7 w-7 animate-spin text-[#2563EB]" />
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
}
