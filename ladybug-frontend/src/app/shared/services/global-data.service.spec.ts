import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { GlobalDataService } from './global-data.service';
import { ErrorHandling } from '../classes/error-handling.service';

describe('GlobalDataService', () => {
  const VIEWS_URL = 'api/testtool/views';
  const LINK_METHODS_URL = 'api/testtool/link-methods';
  const BUTTON_TEXT_URL = 'api/testtool/custom-report-action-button-text';

  let service: GlobalDataService;
  let http: HttpTestingController;
  let ready: boolean[];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()],
    });
    service = TestBed.inject(GlobalDataService);
    http = TestBed.inject(HttpTestingController);
    ready = [];
    service.ready$.subscribe((value) => ready.push(value));
  });

  afterEach(() => http.verify());

  it('should be ready only after all data has been received', () => {
    service.fetchAll();
    http.expectOne(VIEWS_URL).flush({ first: { name: 'first' }, second: { name: 'second' } });
    http.expectOne(LINK_METHODS_URL).flush(['PATH_AND_TYPE', 'CHECKPOINT_NR']);
    expect(ready).toEqual([false]);
    http.expectOne(BUTTON_TEXT_URL).flush('Custom action');

    expect(ready).toEqual([false, true]);
    expect(service.getViews().map((v) => v.name)).toEqual(['first', 'second']);
    expect(service.getLinkMethods()).toEqual(['PATH_AND_TYPE', 'CHECKPOINT_NR']);
    expect(service.getCustomReportActionButtonText()).toEqual('Custom action');
  });

  it('should also be ready when there is no custom report action', () => {
    service.fetchAll();
    http.expectOne(VIEWS_URL).flush({});
    http.expectOne(LINK_METHODS_URL).flush([]);
    http.expectOne(BUTTON_TEXT_URL).flush(null);

    expect(ready).toEqual([false, true]);
    expect(service.getCustomReportActionButtonText()).toBeFalsy();
  });

  it('should report the error and not become ready when fetching fails', () => {
    const errorSpy = spyOn(TestBed.inject(ErrorHandling), 'handleUnknownError');
    service.fetchAll();
    http.expectOne(VIEWS_URL).flush({ first: { name: 'first' } });
    http.expectOne(BUTTON_TEXT_URL).flush('Custom action');
    http.expectOne(LINK_METHODS_URL).flush('', { status: 500, statusText: 'Server error' });

    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(ready).toEqual([false]);
  });
});
