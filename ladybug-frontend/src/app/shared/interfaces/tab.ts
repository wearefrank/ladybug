import { DetachedRouteHandle } from '@angular/router';
import { destroyDetachedRouteHandle } from '../util/route-handle-util';

export const KEY_DEBUG = 'debug';
export const KEY_TEST = 'test';
export const KEY_REPORT = 'report';
export const KEY_COMPARE = 'compare';

export type routeKind = 'debug' | 'test' | 'report' | 'compare';
export type debugOrTest = 'debug' | 'test';

/**
 * A tab of the application. When the tab is not shown, its component tree is detached by the
 * router and kept in a DetachedRouteHandle (see AppRouteReuseStrategy), so that it can be shown
 * again with its state intact.
 *
 * This class owns the policy about destroying that component tree:
 * - The handle is destroyed when it will never be reattached anymore: when the tab is closed,
 *   when the key changes (a new component was created for the new key), or when it is replaced.
 * - The handle is forgotten without destroying it when the router reattaches it. The component
 *   is then shown again and the router manages its life cycle.
 */
export class Tab {
  private detachedHandle?: DetachedRouteHandle;

  constructor(
    readonly kind: routeKind,
    private _key: string,
    public title: string,
    // Needed by report or compare tabs when they close, should be debug or test
    readonly returnToKey: debugOrTest,
  ) {}

  get key(): string {
    return this._key;
  }

  get handle(): DetachedRouteHandle | undefined {
    return this.detachedHandle;
  }

  /**
   * For AppRouteReuseStrategy.store(). A handle means that the router detached the component
   * tree of this tab. Null means that the router is reattaching the stored component tree.
   */
  storeHandle(handle: DetachedRouteHandle | null): void {
    if (handle === null) {
      // The component tree is shown again, so it should not be destroyed.
      this.detachedHandle = undefined;
      return;
    }
    if (handle !== this.detachedHandle) {
      // Not expected to happen, because the router reattaches a stored handle before it
      // detaches the component tree again. If it does happen, the old handle is orphaned.
      this.discardHandle();
    }
    this.detachedHandle = handle;
  }

  /**
   * When the key changes, the router creates a new component tree for the new key. A stored
   * component tree belongs to the old key and will never be reattached.
   */
  changeKey(key: string): void {
    if (key !== this._key) {
      this.discardHandle();
      this._key = key;
    }
  }

  /**
   * For when the tab is removed. When the tab is shown, there is no handle; the router destroys
   * the component tree when navigating away, because the tab cannot be found anymore.
   */
  close(): void {
    this.discardHandle();
  }

  private discardHandle(): void {
    destroyDetachedRouteHandle(this.detachedHandle);
    this.detachedHandle = undefined;
  }
}
