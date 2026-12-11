import { inject, Injectable, NgModule } from '@angular/core';
import { ActivatedRouteSnapshot, DetachedRouteHandle, RouteReuseStrategy, RouterModule, Routes } from '@angular/router';
import { DebugComponent } from './debug/debug.component';
import { TestComponent } from './test/test.component';
import { CompareComponent } from './compare/compare.component';
import { TabService } from './shared/services/tab.service';
import { ReportComponent } from './report/report.component';
import { KEY_COMPARE, KEY_DEBUG, KEY_REPORT, KEY_TEST } from './shared/interfaces/tab';
export const routes: Routes = [
  {
    component: DebugComponent,
    path: KEY_DEBUG,
    pathMatch: 'full',
  },
  {
    component: TestComponent,
    path: KEY_TEST,
  },
  {
    component: ReportComponent,
    path: `${KEY_REPORT}/:storageName/:storageId`,
  },
  {
    component: CompareComponent,
    path: `${KEY_COMPARE}/:leftStorageName/:leftStorageId/:rightStorageName/:rightStorageId`,
  },
  {
    path: '',
    redirectTo: 'debug',
    pathMatch: 'full',
  },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}

@Injectable({
  providedIn: 'root',
})
export class AppRouteReuseStrategy implements RouteReuseStrategy {
  private tabService = inject(TabService);

  shouldDetach(route: ActivatedRouteSnapshot): boolean {
    const key = this.tabService.getKey(route);
    return key !== '' && this.tabService.findTab(key) !== undefined;
  }

  // The RouteReuseStrategy docs say that storing null should erase the stored value.
  // The router does this when it reattaches a stored component: right after retrieve()
  // (see activateRoutes() in Angular's packages/router/src/operators/activate_routes.ts).
  // The handle must then be forgotten: it refers to the component that is being shown,
  // which the router destroys itself when needed. TabService should only destroy handles
  // of components that are detached.
  store(route: ActivatedRouteSnapshot, handle: DetachedRouteHandle | null): void {
    if (route.routeConfig) {
      this.tabService.storeHandle(route, handle);
    }
  }

  shouldAttach(route: ActivatedRouteSnapshot): boolean {
    return this.tabService.getHandle(route) !== undefined;
  }

  retrieve(route: ActivatedRouteSnapshot): DetachedRouteHandle | null {
    return this.tabService.getHandle(route)!;
  }

  shouldReuseRoute(future: ActivatedRouteSnapshot, current: ActivatedRouteSnapshot): boolean {
    return this.tabService.getKey(future) === this.tabService.getKey(current);
  }
}
