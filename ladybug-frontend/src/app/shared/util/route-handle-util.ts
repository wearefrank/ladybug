import { ComponentRef } from '@angular/core';
import { DetachedRouteHandle } from '@angular/router';

/**
 * Destroys the component tree inside a DetachedRouteHandle.
 *
 * When a RouteReuseStrategy stores a handle, the router only detaches the component; it does not
 * destroy it. When the strategy later drops the handle without destroying it, the component tree
 * stays alive: ngOnDestroy never runs and its subscriptions keep running.
 *
 * DetachedRouteHandle is opaque in Angular's public API. At runtime it is the router-internal type
 * DetachedRouteHandleInternal = { componentRef, route, contexts }, which has had the field
 * componentRef since RouteReuseStrategy was introduced in Angular 2.3.0.
 *
 * TODO: When we use Angular >= 22.2, replace the body with a call to destroyDetachedRouteHandle()
 * from @angular/router (https://github.com/angular/angular/pull/65991). Import it under an alias
 * because it has the same name as this function. Keep accepting undefined: Angular's function
 * does not, but our callers rely on it. For example, removing the tab that is currently shown
 * passes undefined, because that tab's handle was erased when it was reattached.
 */
export function destroyDetachedRouteHandle(handle: DetachedRouteHandle | undefined): void {
  (handle as { componentRef?: ComponentRef<unknown> } | undefined)?.componentRef?.destroy();
}
