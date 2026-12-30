import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, interval, map } from 'rxjs';
import type { LiveMetric } from '../models/enterprise.models';

@Injectable({ providedIn: 'root' })
export class EnterpriseStateService {
  private readonly metricSubject = new BehaviorSubject<LiveMetric>({
    capacity: 84,
    utilization: 71,
    updatedAt: new Date().toISOString(),
  });

  readonly metrics$: Observable<LiveMetric> = this.metricSubject.asObservable();

  startLiveStream(): Observable<LiveMetric> {
    return interval(3000).pipe(
      map((tick) => {
        const capacity = 82 + ((tick * 3) % 7);
        const utilization = 68 + ((tick * 5) % 10);
        const metric = {
          capacity,
          utilization,
          updatedAt: new Date().toISOString(),
        };
        this.metricSubject.next(metric);
        return metric;
      }),
    );
  }

  updateMetric(update: Partial<LiveMetric>): void {
    this.metricSubject.next({ ...this.metricSubject.value, ...update });
  }
}
