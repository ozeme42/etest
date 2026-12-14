import React, { createContext, useContext } from 'react';
import SmartPullToRefresh from '../common/SmartPullToRefresh';

const EmbeddedHubContext = createContext(false);

export function EmbeddedHubProvider({ children, value = true }) {
  return (
    <EmbeddedHubContext.Provider value={value}>
      {children}
    </EmbeddedHubContext.Provider>
  );
}

export function useIsEmbeddedHub() {
  return useContext(EmbeddedHubContext);
}

/**
 * Shared v2 page shell with ambient color glows, responsive padding, and optional pull-to-refresh.
 * Automatically compacts when mounted inside a unified Workspace / Hub container.
 */
export default function PageShell({
  children,
  onRefresh,
  maxWidth = 'max-w-6xl',
  className = '',
  embedded = false
}) {
  const isEmbeddedHub = useIsEmbeddedHub();
  const compact = embedded || isEmbeddedHub;

  if (compact) {
    return (
      <div className={`flex w-full flex-col gap-3.5 sm:gap-4 ${className}`}>
        {children}
      </div>
    );
  }

  const content = (
    <div className={`relative min-h-screen overflow-hidden bg-[var(--color-bg)] pb-24 ${className}`}>
      {/* Subtle ambient background glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-32 left-1/4 h-80 w-80 rounded-full bg-indigo-500/12 blur-3xl dark:bg-indigo-500/18" />
        <div className="absolute top-24 right-1/6 h-72 w-72 rounded-full bg-fuchsia-500/10 blur-3xl dark:bg-fuchsia-500/14" />
        <div className="absolute bottom-16 left-1/3 h-72 w-72 rounded-full bg-cyan-500/8 blur-3xl dark:bg-cyan-500/12" />
      </div>

      <div className={`relative z-10 mx-auto flex w-full ${maxWidth} flex-col gap-3.5 px-3 pt-3 sm:gap-5 sm:px-6 sm:pt-6`}>
        {children}
      </div>
    </div>
  );

  if (onRefresh) {
    return <SmartPullToRefresh onRefresh={onRefresh}>{content}</SmartPullToRefresh>;
  }

  return content;
}
