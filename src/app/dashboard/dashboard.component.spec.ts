import { signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import { provideRouter } from '@angular/router';
import { DashboardComponent } from './dashboard.component';
import { AuthService } from '../auth/services/auth.service';
import { TASK_API_BASE_URL, TaskApiService } from './task-api.service';
import { of } from 'rxjs';
import { vi } from 'vitest';

describe('DashboardComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { user: signal({ fullName: 'Alex Morgan', email: 'alex@example.com' }) },
        },
        { provide: TASK_API_BASE_URL, useValue: 'https://example.test' },
        {
          provide: TaskApiService,
          useValue: {
            getTasks: () =>
              of({
                success: true,
                message: 'Tasks retrieved',
                data: {
                  tasks: [
                    {
                      id: 'task-1',
                      title: 'Existing task',
                      description: 'Existing description',
                      status: 'open',
                      createdBy: 'alex@example.com',
                    },
                  ],
                },
                errors: [],
              }),
            createTask: () => of({ id: 'created-task' }),
            updateTask: () => of({}),
          },
        },
      ],
    }).compileComponents();
  });

  it('should open the task dialog with title, description, and status fields', async () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    compiled.querySelector<HTMLButtonElement>('.new-task-button')?.click();
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.documentRootLoader(fixture);
    const dialog = await loader.getHarness(MatDialogHarness);
    expect(await dialog.getHarness(MatInputHarness.with({ selector: 'input' }))).toBeTruthy();
    expect(await dialog.getHarness(MatInputHarness.with({ selector: 'textarea' }))).toBeTruthy();
    expect(await dialog.getHarness(MatSelectHarness)).toBeTruthy();
    const cancelButton = await dialog.getHarness(MatButtonHarness.with({ text: 'Cancel' }));
    await cancelButton.click();
  });

  it('should open an existing task in the edit dialog', async () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    compiled.querySelector<HTMLButtonElement>('button[aria-label="Edit Existing task"]')?.click();
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.documentRootLoader(fixture);
    const dialog = await loader.getHarness(MatDialogHarness);
    const titleInput = await dialog.getHarness(MatInputHarness.with({ selector: 'input' }));
    expect(await titleInput.getValue()).toBe('Existing task');
    const cancelButton = await dialog.getHarness(MatButtonHarness.with({ text: 'Cancel' }));
    await cancelButton.click();
  });

  it('should hide tasks created by another user', () => {
    const taskApi = TestBed.inject(TaskApiService);
    vi.spyOn(taskApi, 'getTasks').mockReturnValue(
      of({
        success: true,
        message: 'Tasks retrieved',
        data: {
          tasks: [
            {
              id: 'my-task',
              title: 'My task',
              createdBy: 'alex@example.com',
            },
            {
              id: 'other-task',
              title: 'Other task',
              createdBy: 'other@example.com',
            },
          ],
        },
        errors: [],
      }),
    );

    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent).toContain('My task');
    expect(compiled.textContent).not.toContain('Other task');
  });

  it('should show the signed-in user in the dashboard header and greeting', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Alex');
    expect(compiled.querySelector('.profile-name')?.textContent).toContain('Alex Morgan');
    expect(compiled.querySelector('.profile-email')?.textContent).toContain('alex@example.com');
    expect(compiled.querySelector('.notification-indicator')).toBeNull();
    expect(compiled.querySelector('.profile-chip mat-icon')).toBeNull();
  });
});
