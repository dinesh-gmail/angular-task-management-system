import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AppFooterComponent } from '../layout/app-footer.component';
import { AppHeaderComponent } from '../layout/app-header.component';
import type {
  AllocationRow,
  ChatMessage,
  LiveMetric,
} from '../models/enterprise.models';
import { EnterpriseStateService } from './enterprise-state.service';

@Component({
  selector: 'app-enterprise',
  imports: [
    AppHeaderComponent,
    AppFooterComponent,
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
  ],
  templateUrl: './enterprise.component.html',
  styleUrl: './enterprise.component.css',
})
export class EnterpriseComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly state = inject(EnterpriseStateService);

  protected readonly liveMetric = signal<LiveMetric>({
    capacity: 84,
    utilization: 71,
    updatedAt: new Date().toISOString(),
  });
  protected readonly streamConnected = signal(true);
  protected readonly activeTab = signal<'allocation' | 'charts' | 'copilot'>('allocation');
  protected readonly search = signal('');
  protected readonly page = signal(1);
  protected readonly pageSize = 8;

  private readonly allocationRows = signal<AllocationRow[]>([
    { id: 1, person: 'Avery Morgan', role: 'Engineering Lead', jan: 82, feb: 76, mar: 88, apr: 70, team: 'Platform' },
    { id: 2, person: 'Jordan Kim', role: 'Staff Engineer', jan: 92, feb: 84, mar: 79, apr: 86, team: 'Platform' },
    { id: 3, person: 'Sam Rivera', role: 'Product Designer', jan: 65, feb: 72, mar: 68, apr: 74, team: 'Design' },
    { id: 4, person: 'Taylor Chen', role: 'Product Manager', jan: 70, feb: 78, mar: 82, apr: 76, team: 'Product' },
    { id: 5, person: 'Morgan Lee', role: 'Frontend Engineer', jan: 88, feb: 91, mar: 84, apr: 80, team: 'Platform' },
    { id: 6, person: 'Casey Patel', role: 'UX Researcher', jan: 58, feb: 64, mar: 72, apr: 69, team: 'Design' },
    { id: 7, person: 'Riley Smith', role: 'Backend Engineer', jan: 96, feb: 89, mar: 85, apr: 92, team: 'Platform' },
    { id: 8, person: 'Jamie Adams', role: 'Data Analyst', jan: 75, feb: 81, mar: 77, apr: 83, team: 'Product' },
    { id: 9, person: 'Alex Wong', role: 'QA Engineer', jan: 67, feb: 73, mar: 79, apr: 71, team: 'Platform' },
    { id: 10, person: 'Drew Garcia', role: 'Content Strategist', jan: 62, feb: 68, mar: 66, apr: 70, team: 'Product' },
  ]);

  protected readonly filteredRows = computed(() =>
    this.allocationRows().filter((row) =>
      `${row.person} ${row.role} ${row.team}`.toLowerCase().includes(this.search().toLowerCase()),
    ),
  );
  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredRows().length / this.pageSize)),
  );
  protected readonly pagedRows = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filteredRows().slice(start, start + this.pageSize);
  });

  protected readonly messages = signal<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'I can help analyze allocation risk, summarize capacity, or draft a stakeholder update.',
      citations: ['Capacity plan', 'Q2 portfolio'],
    },
  ]);
  protected readonly prompt = signal('');
  protected readonly isStreaming = signal(false);

  ngOnInit(): void {
    this.state.metrics$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((metric) => this.liveMetric.set(metric));
    this.state.startLiveStream().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }

  protected setTab(tab: 'allocation' | 'charts' | 'copilot'): void {
    this.activeTab.set(tab);
  }

  protected setSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
  }

  protected changePage(delta: number): void {
    this.page.update((page) => Math.min(this.totalPages(), Math.max(1, page + delta)));
  }

  protected updateAllocation(rowId: number, month: 'jan' | 'feb' | 'mar' | 'apr', event: Event): void {
    const value = Math.min(100, Math.max(0, Number((event.target as HTMLInputElement).value) || 0));
    this.allocationRows.update((rows) =>
      rows.map((row) => (row.id === rowId ? { ...row, [month]: value } : row)),
    );
  }

  protected sendPrompt(): void {
    const prompt = this.prompt().trim();
    if (!prompt || this.isStreaming()) return;

    this.messages.update((messages) => [...messages, { role: 'user', text: prompt }]);
    this.prompt.set('');
    this.isStreaming.set(true);
    const response =
      '## Capacity summary\n\nCurrent utilization is **' +
      this.liveMetric().utilization +
      '%**. Platform capacity is healthy, but April has two roles above 90%.\n\n| Area | Signal |\n|---|---|\n| Platform | Review near-term load |\n| Design | Capacity available |\n\nRecommend shifting 8–10% of frontend capacity before the next planning checkpoint.';

    const assistantMessage: ChatMessage = { role: 'assistant', text: '', citations: ['Live capacity stream', 'Allocation matrix'] };
    this.messages.update((messages) => [...messages, assistantMessage]);
    let index = 0;
    const timer = window.setInterval(() => {
      index += 4;
      this.messages.update((messages) => {
        const updated = [...messages];
        updated[updated.length - 1] = { ...updated[updated.length - 1], text: response.slice(0, index) };
        return updated;
      });
      if (index >= response.length) {
        window.clearInterval(timer);
        this.isStreaming.set(false);
      }
    }, 24);
  }

  protected markdown(text: string): string {
    const escape = (value: string) =>
      value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const lines = escape(text).split('\n');
    return lines
      .map((line) => {
        if (line.startsWith('## ')) return `<h3>${line.slice(3).replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')}</h3>`;
        if (line.startsWith('|') && line.endsWith('|')) {
          const cells = line.slice(1, -1).split('|').map((cell) => cell.trim());
          if (cells.every((cell) => /^-+$/.test(cell))) return '';
          return `<table-row>${cells.map((cell) => `<table-cell>${cell}</table-cell>`).join('')}</table-row>`;
        }
        if (!line.trim()) return '';
        return `<p>${line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')}</p>`;
      })
      .join('');
  }

  protected allocationTone(value: number): string {
    if (value >= 90) return 'over';
    if (value >= 80) return 'high';
    if (value >= 70) return 'medium';
    return 'low';
  }

  protected allocationValue(row: AllocationRow, month: string): number {
    return row[month as 'jan' | 'feb' | 'mar' | 'apr'];
  }

  protected trackByRow(_: number, row: AllocationRow): number {
    return row.id;
  }
}
