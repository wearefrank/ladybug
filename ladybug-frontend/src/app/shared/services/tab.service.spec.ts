import { TestBed } from '@angular/core/testing';

import { MetadataFilter, TabService, HtmlNavigation } from './tab.service';
import { KEY_DEBUG } from '../interfaces/tab';
import { ActivatedRouteSnapshot, convertToParamMap, UrlSegment } from '@angular/router';

describe('TabService', () => {
  let service: TabService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TabService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('A route to the debug tab without query parameters gets key DEBUG', () => {
    const route = getDefaultActivatedRouteSnapshotWithPath(KEY_DEBUG);
    expect(service.getKey(route)).toEqual(`${KEY_DEBUG}`);
  });

  it('A route to the debug tab with query parameter gets key DEBUG so is the same route', () => {
    const route = getDefaultActivatedRouteSnapshotWithPath(KEY_DEBUG);
    route.queryParams = {
      'filter-host': 'Host A',
      'filter-application': 'Application X',
    };
    expect(service.getKey(route)).toEqual(KEY_DEBUG);
  });

  it('When query parameters have no filters then no filters in navigation', () => {
    const filters: MetadataFilter[] = service.debugRouteGetFilters(convertToParamMap({}));
    expect(filters.length).toEqual(0);
    service.setDebugTabFilters(filters);
    const navigation: HtmlNavigation = service.getNavigation(KEY_DEBUG);
    expect(navigation.path).toEqual([KEY_DEBUG]);
    expect(navigation.queryParameters).toEqual(undefined);
  });

  it('When query parameters have filters then filters parsed and returned in navigation', () => {
    const filters: MetadataFilter[] = service.debugRouteGetFilters(
      convertToParamMap({
        sort: 'asc',
        'filter-host': 'Host A',
        'filter-application': 'Application X',
      }),
    );
    expect(filters.length).toEqual(2);
    expect(filters[0].metadataName).toEqual('application');
    expect(filters[0].value).toEqual('Application X');
    expect(filters[1].metadataName).toEqual('host');
    expect(filters[1].value).toEqual('Host A');
    service.setDebugTabFilters(filters);
    const navigation: HtmlNavigation = service.getNavigation(KEY_DEBUG);
    expect(navigation.path).toEqual([KEY_DEBUG]);
    expect(navigation.queryParameters).toEqual({
      'filter-application': 'Application X',
      'filter-host': 'Host A',
    });
  });

  it('When query parameters have filters in different order then same filters', () => {
    const filters: MetadataFilter[] = service.debugRouteGetFilters(
      convertToParamMap({
        'filter-application': 'Application X',
        'filter-host': 'Host A',
      }),
    );
    expect(filters.length).toEqual(2);
    expect(filters[0].metadataName).toEqual('application');
    expect(filters[0].value).toEqual('Application X');
    expect(filters[1].metadataName).toEqual('host');
    expect(filters[1].value).toEqual('Host A');
  });

  it('When debug tab filters are cleared then navigation to debug tab has no query parameters', () => {
    service.setDebugTabFilters([service.filterQuery2MetadataFilter('host', 'Host A')]);
    service.setDebugTabFilters([]);
    const navigation: HtmlNavigation = service.getNavigation(KEY_DEBUG);
    expect(navigation.path).toEqual([KEY_DEBUG]);
    expect(navigation.queryParameters).toEqual(undefined);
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
