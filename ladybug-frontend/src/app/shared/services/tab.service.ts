import { Injectable } from '@angular/core';
import { ReplaySubject, Subject } from 'rxjs';
import { debugOrTest, KEY_COMPARE, KEY_DEBUG, KEY_REPORT, KEY_TEST, routeKind, Tab } from '../interfaces/tab';
import { ActivatedRouteSnapshot, DetachedRouteHandle, ParamMap } from '@angular/router';
import { isNumber } from '../../shared/util/util';
import { CompareData } from '../../compare/compare-data';
import { HierarchicalReport } from '../interfaces/hierarchical-report';

export interface MetadataFilter {
  metadataName: string;
  value: string;
  exact: boolean;
  shownValue: string;
}

export interface HtmlNavigation {
  path: string[];
  queryParameters?: Record<string, string>;
}

const FILTER_PREFIX = 'filter-';

@Injectable({
  providedIn: 'root',
})
export class TabService {
  private tabs: Tab[] = [
    {
      kind: KEY_DEBUG,
      key: KEY_DEBUG,
      title: 'Debug',
      returnToKey: KEY_DEBUG,
    },
    {
      kind: KEY_TEST,
      key: KEY_TEST,
      title: 'Test',
      returnToKey: KEY_TEST,
    },
  ];

  private refreshSubject: Subject<string | null> = new ReplaySubject();
  public refresh$ = this.refreshSubject.asObservable();
  private compareCache: Map<string, CompareData> = new Map<string, CompareData>();
  private reportCache: Map<string, HierarchicalReport> = new Map<string, HierarchicalReport>();

  getTabs(): Tab[] {
    return [...this.tabs];
  }

  removeTab(key: string): void {
    const optionalRemovedTab: Tab | undefined = this.findTab(key);
    const navigation: debugOrTest | null = optionalRemovedTab === undefined ? null : optionalRemovedTab.returnToKey;
    this.tabs = this.tabs.filter((t) => t.key !== key);
    if (this.compareCache.has(key)) {
      this.compareCache.delete(key);
    }
    if (this.reportCache.has(key)) {
      this.reportCache.delete(key);
    }
    this.refreshSubject.next(navigation);
  }

  setDebugTabFilters(filters: MetadataFilter[]): void {
    const debugTab: Tab | undefined = this.findDebugTab();
    if (debugTab === undefined) {
      throw new Error('Cannot set filters of debug tab because there is no debug tab');
    }
    debugTab.queryParameters = filters.length === 0 ? undefined : this.filtersToQueryParameters(filters);
  }

  openReportTab(
    storageName: string,
    storageId: number,
    name: string,
    report?: HierarchicalReport,
    returnToKey?: debugOrTest,
  ): void {
    const key: string = this.getReportTabKey(storageName, storageId);
    if (this.findTab(key) === undefined) {
      this.addTab(KEY_REPORT, key, name, returnToKey);
    }
    // Do not renew cache when same storage name and storage id combination
    // is opened with an updated report. The user should close the tab
    // to update the cache.
    if (report !== undefined && this.reportCache.get(key) === undefined) {
      this.reportCache.set(key, report);
    }
    this.refreshSubject.next(key);
  }

  openCompareTab(
    leftStorageName: string,
    leftStorageId: number,
    rightStorageName: string,
    rightStorageId: number,
    data: CompareData,
    returnToKey?: debugOrTest,
  ): void {
    const key: string = this.getCompareTabKey(leftStorageName, leftStorageId, rightStorageName, rightStorageId);
    if (this.findTab(key) === undefined) {
      this.addTab(KEY_COMPARE, key, 'Compare', returnToKey);
      this.compareCache.set(key, data);
    }
    this.refreshSubject.next(key);
  }

  getCompareData(key: string): CompareData | undefined {
    return this.compareCache.get(key);
  }

  getReportData(key: string): HierarchicalReport | undefined {
    return this.reportCache.get(key);
  }

  storeHandle(route: ActivatedRouteSnapshot, handle: DetachedRouteHandle): void {
    const key = this.getKey(route);
    const tab: Tab | undefined = this.findTab(key);
    if (tab === undefined) {
      throw new Error(`TabService.storeHandle() finds no tab with key ${key}`);
    }
    tab.handle = handle;
  }

  getHandle(route: ActivatedRouteSnapshot): DetachedRouteHandle | undefined {
    const key = this.getKey(route);
    const tab: Tab | undefined = this.findTab(key);
    return tab === undefined ? undefined : tab.handle;
  }

  getReportTabKey(storageName: string, storageId: number): string {
    return [KEY_REPORT, storageName, `${storageId}`].join('/');
  }

  getCompareTabKey(
    leftStorageName: string,
    leftStorageId: number,
    rightStorageName: string,
    rightStorageId: number,
  ): string {
    return [KEY_COMPARE, leftStorageName, `${leftStorageId}`, rightStorageName, `${rightStorageId}`].join('/');
  }

  getKey(route: ActivatedRouteSnapshot): string {
    const routePath: string = route.routeConfig?.path || '';
    if (routePath.length === 0) {
      return '';
    }
    const kind = routePath.split('/', 1)[0];
    switch (kind) {
      case KEY_DEBUG: {
        return `${KEY_DEBUG}`;
      }
      case KEY_TEST: {
        return kind;
      }
      case KEY_REPORT: {
        const storageName: string = this.routeParam(route, 'storageName');
        const storageIdStr: string = this.routeParam(route, 'storageId');
        if (!isNumber(storageIdStr)) {
          throw new Error(`Tried to parse a numberic storage id from string ${storageIdStr}`);
        }
        const storageId: number = +storageIdStr;
        return this.getReportTabKey(storageName, storageId);
      }
      case KEY_COMPARE: {
        const leftStorageName = this.routeParam(route, 'leftStorageName');
        const leftStorageIdStr = this.routeParam(route, 'leftStorageId');
        const rightStorageName = this.routeParam(route, 'rightStorageName');
        const rightStorageIdStr = this.routeParam(route, 'rightStorageId');
        if (!isNumber(leftStorageIdStr)) {
          throw new Error(`Tried to parse a numeric left storage id from string ${leftStorageIdStr}`);
        }
        if (!isNumber(rightStorageIdStr)) {
          throw new Error(`Tried to parse a numeric right storage id from string ${rightStorageIdStr}`);
        }
        const leftStorageId: number = +leftStorageIdStr;
        const rightStorageId: number = +rightStorageIdStr;
        return this.getCompareTabKey(leftStorageName, leftStorageId, rightStorageName, rightStorageId);
      }
      default: {
        throw new Error(`Unknown route kind ${kind}`);
      }
    }
  }

  setTitle(key: string, title: string): void {
    const tab: Tab | undefined = this.findTab(key);
    if (tab === undefined) {
      throw new Error(`Cannot set title of tab because no tab for key ${key}`);
    }
    tab.title = title;
  }

  getPathParam(route: ActivatedRouteSnapshot, parameter: string): string {
    return route.paramMap.get(parameter) as string;
  }

  debugRouteGetFilters(queryParameters: ParamMap): MetadataFilter[] {
    const filterParameters: string[] = [];
    for (const k of queryParameters.keys) {
      if (k.slice(0, FILTER_PREFIX.length) === FILTER_PREFIX) {
        filterParameters.push(k);
      }
    }
    filterParameters.sort();
    const result: MetadataFilter[] = [];
    for (const s of filterParameters) {
      result.push(this.filterQuery2MetadataFilter(s.slice(FILTER_PREFIX.length), queryParameters.get(s)!));
    }
    return result;
  }

  filterQuery2MetadataFilter(metadataName: string, query: string): MetadataFilter {
    const exact = query.startsWith('[[[') && query.endsWith(']]]');
    let shownValue: string = query;
    if (exact) {
      shownValue = query.slice(3, -3);
    }
    return {
      metadataName,
      value: query,
      exact,
      shownValue,
    };
  }

  findTab(key: string): Tab | undefined {
    const result: Tab[] = this.tabs.filter((t) => t.key === key);
    if (result.length === 0) {
      return undefined;
    } else if (result.length === 1) {
      return result[0];
    } else {
      throw new Error(`Multiple tabs found for key ${key}`);
    }
  }

  getNavigation(key: string): HtmlNavigation {
    const tab: Tab | undefined = this.findTab(key);
    return {
      path: key.split('/'),
      queryParameters: tab?.queryParameters,
    };
  }

  private addTab(kind: routeKind, key: string, title?: string, returnToKey?: debugOrTest): Tab {
    const tab: Tab = {
      kind,
      key,
      title: title === undefined ? key : title,
      returnToKey: returnToKey === undefined ? 'debug' : returnToKey,
    };
    this.tabs.push(tab);
    return tab;
  }

  private routeParam(route: ActivatedRouteSnapshot, parameter: string): string {
    return route.params[parameter] || '';
  }

  private filtersToQueryParameters(filters: MetadataFilter[]): Record<string, string> {
    const result: Record<string, string> = {};
    for (const f of filters) {
      result[`${FILTER_PREFIX}${f.metadataName}`] = f.value;
    }
    return result;
  }

  private findDebugTab(): Tab | undefined {
    const result: Tab[] = this.tabs.filter((t) => t.kind === KEY_DEBUG);
    if (result.length === 0) {
      return undefined;
    } else if (result.length === 1) {
      return result[0];
    } else {
      throw new Error('Expected to find exactly one debug tab');
    }
  }
}
