import { TestBed } from '@angular/core/testing';

import { MetadataFilter, TabService, HtmlNavigation } from './tab.service';
import { KEY_DEBUG, KEY_REPORT } from '../interfaces/tab';
import { ActivatedRouteSnapshot, DetachedRouteHandle, UrlSegment } from '@angular/router';

describe('TabService', () => {
  let service: TabService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TabService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('When a word has special characters then it can be encoded for URLs and decoded again', () => {
    const word = 'beautiful world?&';
    const encoded = encodeURIComponent(word);
    expect(encoded).not.toContain('?');
    expect(encoded).not.toContain(' ');
    expect(encoded).not.toContain('&');
    const decoded = decodeURIComponent(encoded);
    expect(decoded).toEqual(word);
  });

  it('When activated route has no filters then no filters and key is just debug', () => {
    let route = getDefaultActivatedRouteSnapshotWithPath(KEY_DEBUG);
    route.queryParams = {};
    const filters: MetadataFilter[] = service.routeGetFilters(route);
    expect(filters.length).toEqual(0);
    expect(service.getKey(route)).toEqual(`${KEY_DEBUG}`);
    const navigation: HtmlNavigation = service.keyToNavigation(KEY_DEBUG);
    expect(navigation.path).toEqual([KEY_DEBUG]);
    expect(navigation.queryParameters).toEqual(undefined);
  });

  it('When activated route has filters then parsed and added to key', () => {
    let route = getDefaultActivatedRouteSnapshotWithPath(KEY_DEBUG);
    route.queryParams = {
      'filter-host': 'Host A',
      'filter-application': 'Application X',
    };
    const filters: MetadataFilter[] = service.routeGetFilters(route);
    expect(filters.length).toEqual(2);
    expect(filters[0].metadataName).toEqual('application');
    expect(filters[0].value).toEqual('Application X');
    expect(filters[1].metadataName).toEqual('host');
    expect(filters[1].value).toEqual('Host A');
    expect(service.getKey(route)).toEqual(`${KEY_DEBUG}?filter-application=Application%20X&filter-host=Host%20A`);
    const navigation: HtmlNavigation = service.keyToNavigation(service.getKey(route));
    expect(navigation.path).toEqual([KEY_DEBUG]);
    expect(navigation.queryParameters).toEqual({
      'filter-application': 'Application X',
      'filter-host': 'Host A',
    });
  });

  it('When activated route has filters in different order then same filters and same key', () => {
    let route = getDefaultActivatedRouteSnapshotWithPath(KEY_DEBUG);
    route.queryParams = {
      'filter-application': 'Application X',
      'filter-host': 'Host A',
    };
    const filters: MetadataFilter[] = service.routeGetFilters(route);
    expect(filters.length).toEqual(2);
    expect(filters[0].metadataName).toEqual('application');
    expect(filters[0].value).toEqual('Application X');
    expect(filters[1].metadataName).toEqual('host');
    expect(filters[1].value).toEqual('Host A');
    expect(service.getKey(route)).toEqual(`${KEY_DEBUG}?filter-application=Application%20X&filter-host=Host%20A`);
    const navigation: HtmlNavigation = service.keyToNavigation(service.getKey(route));
    expect(navigation.path).toEqual([KEY_DEBUG]);
    expect(navigation.queryParameters).toEqual({
      'filter-application': 'Application X',
      'filter-host': 'Host A',
    });
  });

  it('When filter query is exact filter then recognized and filtered value extracted', () => {
    const actual: MetadataFilter = service.filterQuery2MetadataFilter('metadataName', '[[[Some value]]]');
    expect(actual.metadataName).toEqual('metadataName');
    expect(actual.value).toEqual('[[[Some value]]]');
    expect(actual.exact).toEqual(true);
    expect(actual.shownValue).toEqual('Some value');
  });

  it('When filter query is not exact then shown value equals value', () => {
    const actual: MetadataFilter = service.filterQuery2MetadataFilter('metadataName', 'Some value');
    expect(actual.metadataName).toEqual('metadataName');
    expect(actual.value).toEqual('Some value');
    expect(actual.exact).toEqual(false);
    expect(actual.shownValue).toEqual('Some value');
  });

  describe('Detached debug component', () => {
    let destroySpy: jasmine.Spy;
    let handle: DetachedRouteHandle;
    let defaultRoute: ActivatedRouteSnapshot;

    beforeEach(() => {
      destroySpy = jasmine.createSpy('destroy');
      // Mimics the router-internal shape of a DetachedRouteHandle.
      handle = { componentRef: { destroy: destroySpy } } as DetachedRouteHandle;
      defaultRoute = getDefaultActivatedRouteSnapshotWithPath(KEY_DEBUG);
      defaultRoute.queryParams = {};
      service.visitDebugTab(defaultRoute);
      service.storeHandle(defaultRoute, handle);
    });

    it('When debug tab is visited with other filters then old detached debug component is destroyed', () => {
      const filteredRoute = getDefaultActivatedRouteSnapshotWithPath(KEY_DEBUG);
      filteredRoute.queryParams = { 'filter-host': 'Host A' };
      service.visitDebugTab(filteredRoute);
      expect(destroySpy).toHaveBeenCalledTimes(1);
      expect(service.getHandle(defaultRoute)).toBeUndefined();
      expect(service.getHandle(filteredRoute)).toBeUndefined();
    });

    it('When debug tab is visited with same filters then detached debug component is kept', () => {
      service.visitDebugTab(defaultRoute);
      expect(destroySpy).not.toHaveBeenCalled();
      expect(service.getHandle(defaultRoute)).toBe(handle);
    });

    it('When debug component is reattached then handle is forgotten and not destroyed', () => {
      // We simulate that the data in the handler is shown on the screen again.
      // We do not need the handler anymore, but the components inside are not
      // destroyed because they are shown again.
      service.storeHandle(defaultRoute, null);
      expect(destroySpy).not.toHaveBeenCalled();
      expect(service.getHandle(defaultRoute)).toBeUndefined();
    });
  });

  describe('Detached report component', () => {
    let destroySpy: jasmine.Spy;
    let reportRoute: ActivatedRouteSnapshot;
    let reportKey: string;

    beforeEach(() => {
      destroySpy = jasmine.createSpy('destroy');
      reportRoute = getDefaultActivatedRouteSnapshotWithPath(`${KEY_REPORT}/:storageName/:storageId`);
      reportRoute.params = { storageName: 'someStorage', storageId: '42' };
      service.openReportTab('someStorage', 42, 'Some report');
      reportKey = service.getReportTabKey('someStorage', 42);
    });

    it('When tab that is not shown is removed then its detached component is destroyed', () => {
      service.storeHandle(reportRoute, { componentRef: { destroy: destroySpy } } as DetachedRouteHandle);
      service.removeTab(reportKey);
      expect(destroySpy).toHaveBeenCalledTimes(1);
      expect(service.findTab(reportKey)).toBeUndefined();
    });

    it('When shown tab is removed then its component is not destroyed by TabService', () => {
      // Shown after being reattached: the router stored the handle and then erased it.
      service.storeHandle(reportRoute, { componentRef: { destroy: destroySpy } } as DetachedRouteHandle);
      service.storeHandle(reportRoute, null);
      service.removeTab(reportKey);
      expect(destroySpy).not.toHaveBeenCalled();
      expect(service.findTab(reportKey)).toBeUndefined();
    });

    it('When null handle is stored for a removed tab then nothing happens', () => {
      service.removeTab(reportKey);
      expect(() => service.storeHandle(reportRoute, null)).not.toThrow();
    });
  });
});

function getDefaultActivatedRouteSnapshotWithPath(path: string): ActivatedRouteSnapshot {
  return {
    url: [new UrlSegment('products', {}), new UrlSegment('42', {})],
    params: { id: '42' },
    queryParams: { sort: 'asc' },
    fragment: 'details',
    data: {},
    outlet: 'primary',
    component: null,
    routeConfig: {
      path,
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    root: {} as any,
    parent: null,
    firstChild: null,
    children: [],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pathFromRoot: [] as any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    paramMap: new Map() as any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    queryParamMap: new Map() as any,
    toString: () => '/products/42',
    title: '',
  };
}
