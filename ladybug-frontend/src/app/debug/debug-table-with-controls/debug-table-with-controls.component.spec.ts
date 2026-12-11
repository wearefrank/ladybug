import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FilterService } from '../../shared/services/filter.service';

import { DebugTableWithControlsComponent } from './debug-table-with-controls.component';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { View } from '../../shared/interfaces/view';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { DebugTreeStateService } from '../debug-tree-state.service';

describe('DebugTableWithControlsComponent', () => {
  let component: DebugTableWithControlsComponent;
  let fixture: ComponentFixture<DebugTableWithControlsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DebugTableWithControlsComponent],
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        DebugTreeStateService,
        FilterService,
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(DebugTableWithControlsComponent);
    component = fixture.componentInstance;
    component.currentView = {
      name: 'Some view',
      storageName: 'mockStorage',
      metadataNames: ['mockMetadata'],
      metadataLabels: ['mockMetadata'],
      metadataTypes: new Map(),
    } as View;
    component.views = [component.currentView];
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should convert JSON to CSV correctly', () => {
    const testData = [
      { id: 1, name: 'Alice' },
      { id: 2, name: 'Bob' },
    ];

    const expectedCsv = 'id,name\n' + '"1","Alice"\n' + '"2","Bob"';

    const csv = component.jsonToCsv(testData);
    expect(csv).toBe(expectedCsv);
  });

  it('should trigger a CSV file download', () => {
    const spyCreate = spyOn(document, 'createElement').and.callThrough();
    const spyAppend = spyOn(document.body, 'append').and.callThrough();

    component['triggerCsvDownload']('test,data', 'test.csv');

    expect(spyCreate).toHaveBeenCalledWith('a');
    expect(spyAppend).toHaveBeenCalled();
  });
});
