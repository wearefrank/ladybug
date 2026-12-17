import { inject, Injectable } from '@angular/core';
import { BehaviorSubject, forkJoin, Observable } from 'rxjs';
import { HttpService } from './http.service';
import { View } from '../interfaces/view';
import { ErrorHandling } from '../classes/error-handling.service';

/**
 * Provides data from the backend that is fixed while the backend is running and that does not depend on
 * a specific report or checkpoint. The data is fetched once, when the application starts. Wait for ready$
 * to emit true before using the data. Before that, the accessor methods return empty values.
 */
@Injectable({
  providedIn: 'root',
})
export class GlobalDataService {
  private httpService = inject(HttpService);
  private errorHandler = inject(ErrorHandling);
  private readySubject = new BehaviorSubject<boolean>(false);
  private views: View[] = [];
  private linkMethods: string[] = [];
  private customReportActionButtonText: string | null = null;

  // Emits the current state on subscription. Remains false if any of the data could not be fetched.
  readonly ready$: Observable<boolean> = this.readySubject.asObservable();

  // Initializes this service. Must be called only once, when the application starts. Subscribers of ready$
  // rely on this: they receive true at most once and the data does not change afterwards.
  fetchAll(): void {
    forkJoin({
      views: this.httpService.getViews(),
      linkMethods: this.httpService.getLinkMethods(),
      customReportActionButtonText: this.httpService.getCustomReportActionButtonText(),
    }).subscribe({
      next: (data) => {
        this.views = data.views;
        this.linkMethods = data.linkMethods;
        this.customReportActionButtonText = data.customReportActionButtonText;
        this.readySubject.next(true);
      },
      error: (error: unknown) => this.errorHandler.handleUnknownError(error),
    });
  }

  getViews(): View[] {
    return this.views;
  }

  getLinkMethods(): string[] {
    return this.linkMethods;
  }

  // Null or empty if there is no custom report action.
  getCustomReportActionButtonText(): string | null {
    return this.customReportActionButtonText;
  }
}
