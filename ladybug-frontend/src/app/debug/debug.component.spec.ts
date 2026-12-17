import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DebugComponent } from './debug.component';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { routes } from '../app-routing.module';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { GlobalDataService } from '../shared/services/global-data.service';
import { View } from '../shared/interfaces/view';

describe('DebugComponent', () => {
  let component: DebugComponent;
  let fixture: ComponentFixture<DebugComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DebugComponent, RouterTestingModule.withRoutes(routes)],
      providers: [provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(DebugComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show the default view when global data becomes available', () => {
    expect(component.currentView).toBeUndefined();
    receiveGlobalData();
    fixture.detectChanges();
    expectDefaultViewShown(fixture);
  });

  it('should show the default view when global data was already available', () => {
    receiveGlobalData();
    const newFixture = TestBed.createComponent(DebugComponent);
    newFixture.detectChanges();
    expectDefaultViewShown(newFixture);
    newFixture.destroy();
  });
});

function createView(name: string, defaultView: boolean): View {
  return {
    name,
    defaultView,
    storageName: 'Debug',
    crudStorage: false,
    metadataNames: ['storageId'],
    metadataLabels: ['Storage Id'],
    metadataTypes: new Map<string, string>(),
    hasCheckpointMatchers: false,
  };
}

function receiveGlobalData(): void {
  const http = TestBed.inject(HttpTestingController);
  TestBed.inject(GlobalDataService).fetchAll();
  http.expectOne('api/testtool/views').flush({ Other: createView('Other', false), Main: createView('Main', true) });
  http.expectOne('api/testtool/link-methods').flush([]);
  http.expectOne('api/testtool/custom-report-action-button-text').flush('');
}

function expectDefaultViewShown(shown: ComponentFixture<DebugComponent>): void {
  expect(shown.componentInstance.currentView?.name).toEqual('Main');
  expect(shown.nativeElement.querySelector('app-debug-table-with-controls')).not.toBeNull();
}
