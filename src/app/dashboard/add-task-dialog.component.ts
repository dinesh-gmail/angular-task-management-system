import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

export interface AddTaskDialogResult {
  title: string;
  description: string;
  status: 'open' | 'in-progress' | 'done';
}

export interface TaskDialogData {
  title: string;
  description: string;
  status: 'open' | 'in-progress' | 'done';
}

@Component({
  selector: 'app-add-task-dialog',
  imports: [
    FormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  styles: `
    :host {
      display: block;
    }

    .add-task-form {
      display: grid;
      grid-template-columns: 1fr;
      gap: 4px;
      min-width: 0;
      padding-top: 8px;
    }

    mat-form-field {
      width: 100%;
    }

    textarea {
      min-height: 72px;
      resize: vertical;
    }

    [mat-dialog-actions] {
      padding: 8px 24px 24px;
    }
  `,
  template: `
    <h2 mat-dialog-title>{{ isEditing ? 'Edit task' : 'Add task' }}</h2>
    <form mat-dialog-content class="add-task-form" (submit)="save($event)">
      <mat-form-field appearance="outline">
        <mat-label>Title</mat-label>
        <input matInput [(ngModel)]="title" name="title" required />
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>Description</mat-label>
        <textarea matInput [(ngModel)]="description" name="description" required></textarea>
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>Status</mat-label>
        <mat-select [(ngModel)]="status" name="status" required>
          <mat-option value="open">Open</mat-option>
          <mat-option value="in-progress">In progress</mat-option>
          <mat-option value="done">Done</mat-option>
        </mat-select>
      </mat-form-field>

      <div mat-dialog-actions align="end">
        <button mat-button type="button" (click)="cancel()">Cancel</button>
        <button mat-flat-button type="submit" [disabled]="!title.trim() || !description.trim()">
          {{ isEditing ? 'Save changes' : 'Add task' }}
        </button>
      </div>
    </form>
  `,
})
export class AddTaskDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<AddTaskDialogComponent>);
  private readonly data = inject<TaskDialogData | null>(MAT_DIALOG_DATA, { optional: true });

  protected readonly isEditing = Boolean(this.data);
  protected title = this.data?.title ?? '';
  protected description = this.data?.description ?? '';
  protected status: 'open' | 'in-progress' | 'done' = this.data?.status ?? 'open';

  protected cancel(): void {
    this.dialogRef.close();
  }

  protected save(event: Event): void {
    event.preventDefault();
    if (!this.title.trim() || !this.description.trim()) {
      return;
    }

    this.dialogRef.close({
      title: this.title.trim(),
      description: this.description.trim(),
      status: this.status,
    } satisfies AddTaskDialogResult);
  }
}
