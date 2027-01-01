import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { DEFAULT_AUTH_CONTENT } from '../config/auth.defaults';
import { AuthComponent } from '../components/auth.component';
import type { AuthSubmission } from '../../models/auth.models';
import { AuthService, getAuthErrorMessage } from '../services/auth.service';

@Component({
  imports: [AuthComponent, FormsModule],
  selector: 'app-sign-in-page',
  template: `
    @if (challengeName()) {
      <form class="challenge-form" (submit)="onChallengeSubmitted($event)">
        <h1>Additional authentication required</h1>
        <p>
          {{ challengeName() === 'NEW_PASSWORD_REQUIRED'
            ? 'Choose a new password to continue.'
            : 'Enter the verification code to continue.' }}
        </p>
        <label for="challenge-answer">
          {{ challengeName() === 'NEW_PASSWORD_REQUIRED' ? 'New password' : 'Verification code' }}
        </label>
        <input
          id="challenge-answer"
          name="challengeAnswer"
          [(ngModel)]="challengeAnswer"
          [type]="challengeName() === 'NEW_PASSWORD_REQUIRED' ? 'password' : 'text'"
          autocomplete="off"
          required
        />
        <button type="submit" [disabled]="submitting || !challengeAnswer">Continue</button>
        @if (statusMessage) {
          <p role="status">{{ statusMessage }}</p>
        }
      </form>
    } @else {
      <app-auth
        [content]="content"
        [statusMessage]="statusMessage"
        [submitting]="submitting"
        (submitted)="onSubmitted($event)"
      ></app-auth>
    }
  `,
})
export class SignInPage {
  protected readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly challengeName = this.authService.challengeName ?? (() => null);
  protected challengeAnswer = '';
  protected readonly content = DEFAULT_AUTH_CONTENT;
  protected statusMessage = this.route.snapshot.queryParamMap.has('registered')
    ? 'Your account is ready. Please sign in.'
    : '';
  protected submitting = false;

  protected onSubmitted(submission: AuthSubmission): void {
    if (submission.mode !== 'sign-in') {
      return;
    }

    this.submitting = true;
    this.statusMessage = 'Signing in…';
    this.authService
      .signIn({ email: submission.email, password: submission.password })
      .pipe(finalize(() => (this.submitting = false)))
      .subscribe({
        next: () => {
          if (this.authService.challengeName()) {
            this.statusMessage = 'Additional authentication is required.';
            return;
          }
          void this.router.navigateByUrl('/dashboard');
        },
        error: (error: unknown) => {
          this.statusMessage = getAuthErrorMessage(error, 'Sign-in', this.authService.apiBaseUrl);
        },
      });
  }

  protected onChallengeSubmitted(event: Event): void {
    event.preventDefault();
    this.submitting = true;
    this.statusMessage = 'Verifying…';

    this.authService
      .respondToChallenge(this.challengeAnswer)
      .pipe(finalize(() => (this.submitting = false)))
      .subscribe({
        next: () => {
          this.challengeAnswer = '';
          if (this.authService.challengeName()) {
            this.statusMessage = 'Additional authentication is required.';
            return;
          }
          void this.router.navigateByUrl('/dashboard');
        },
        error: (error: unknown) => {
          this.statusMessage = getAuthErrorMessage(
            error,
            'Authentication challenge',
            this.authService.apiBaseUrl,
          );
        },
      });
  }
}
