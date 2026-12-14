import { DetachedRouteHandle } from '@angular/router';

export const KEY_DEBUG = 'debug';
export const KEY_TEST = 'test';
export const KEY_REPORT = 'report';
export const KEY_COMPARE = 'compare';

export type routeKind = 'debug' | 'test' | 'report' | 'compare';
export type debugOrTest = 'debug' | 'test';
export interface Tab {
  kind: routeKind;
  key: string;
  title: string;
  handle?: DetachedRouteHandle;
  // Query parameters to restore when navigating to this tab. Used by the debug
  // tab to remember its URL filters, which are not part of its key.
  queryParameters?: Record<string, string>;
  // Needed by report or compare tabs when they close, should be debug or test
  returnToKey: debugOrTest;
}
