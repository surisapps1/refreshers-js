import type { ComponentType } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

/** Declare which `let` variables of a component re-render it when reassigned. */
export function refreshers(vars: unknown[]): void;
/** Run once after first render; optionally return a cleanup function. */
export function executeOnce(effect: () => void | (() => void)): void;
/** Run after first render and whenever a value in `deps` changes. */
export function executeOnChange(effect: () => void | (() => void), deps: unknown[]): void;
/** Internal: used by the Babel plugin. */
export function useRefreshers<T extends object>(initial: T): T;

type Refresher = {
  /** The value to watch. */
  refresher: unknown;
  /** Wait this long after this value changes before refetching (debounce). Default 0. */
  delayMs?: number;
};

type AsyncViewProps<Data> = {
  style?: StyleProp<ViewStyle>;
  loading: ComponentType;
  error: ComponentType<{ error: string }>;
  success: ComponentType<{ data: Data }>;
  api: (signal: AbortSignal) => Promise<Data>;
  /** Extra attempts after the first failure. Default 0. */
  retries?: number;
  /** Wait before the first retry; doubles each time. Default 1000. */
  retryDelayMs?: number;
  /**
   * Refetch whenever any `refresher` changes, e.g. [{ refresher: search, delayMs: 250 }, { refresher: status }].
   * Keep its length fixed. When several changed at once, the longest `delayMs` is used.
   */
  refreshers?: Refresher[];
  // Caching is disabled for now:
  // cache?: boolean; cacheKey?: string; cacheMs?: number;
};

/** Calls `api` and renders `loading`, `error` or `success`. */
export function AsyncView<Data>(props: AsyncViewProps<Data>): JSX.Element;

// Cache helpers are disabled along with the cache:
// /** Remove cached entries whose key starts with `prefix`; mounted AsyncViews with that key refetch. */
// export function invalidateCache(prefix: string): void;
// /** Remove every cached entry. */
// export function clearCache(): void;
