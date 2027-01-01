import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { SIGN_UP_AUTH_CONTENT } from '../config/auth.defaults';
import { AuthComponent } from '../components/auth.component';
import type { AuthSubmission } from '../../models/auth.models';
import { AuthService, getAuthErrorMessage } from '../services/auth.service';

@Component({
  imports: [AuthComponent],
  selector: 'app-sign-up-page',
  template: `
    <app-auth
      [content]="content"
      [statusMessage]="statusMessage"
      [submitting]="submitting"
      (submitted)="onSubmitted($event)"
    ></app-auth>
  `,
})
export class SignUpPage {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly content = SIGN_UP_AUTH_CONTENT;
  protected statusMessage = '';
  protected submitting = false;

  protected onSubmitted(submission: AuthSubmission): void {
    if (submission.mode !== 'sign-up') {
      return;
    }

    this.submitting = true;
    this.statusMessage = 'Creating your account…';
    this.authService
      .signUp({
        fullName: submission.name,
        email: submission.email,
        password: submission.password,
        agreeToTermsAndPrivacy: submission.acceptTerms,
      })
      .pipe(finalize(() => (this.submitting = false)))
      .subscribe({
        next: () => void this.router.navigateByUrl('/login?registered=true'),
        error: (error: unknown) => {
          this.statusMessage = getAuthErrorMessage(error, 'Sign-up', this.authService.apiBaseUrl);
        },
      });
  }
}
