/*
 * From Uiverse.io by devAaus - https://uiverse.io/devAaus/funny-catfish-94
 * MIT License, Copyright (c) devAaus (Aaus)
 */

import React from 'react';

interface NetworkIssueLoaderProps {
  title?: string;
  subtitle?: string;
}

export const NetworkIssueLoader: React.FC<NetworkIssueLoaderProps> = ({
  title,
  subtitle,
}) => {
  return (
    <div
      className="flex flex-col items-center justify-center gap-3"
      role="status"
      aria-live="polite"
    >
      <div className="flex-col gap-4 w-full flex items-center justify-center">
        <div className="w-20 h-20 border-4 border-transparent text-blue-400 text-4xl animate-spin flex items-center justify-center border-t-blue-400 rounded-full">
          <div className="w-16 h-16 border-4 border-transparent text-red-400 text-2xl animate-spin flex items-center justify-center border-t-red-400 rounded-full" />
        </div>
      </div>

      {(title || subtitle) && (
        <div className="text-center space-y-1">
          {title && (
            <div className="font-sans text-sm font-semibold text-on-surface">
              {title}
            </div>
          )}
          {subtitle && (
            <div className="font-mono text-xs text-on-surface-variant max-w-xs">
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
