import { Component, EventEmitter, Input, Output, input, signal } from '@angular/core';
import { FormField, email, form, required, validate } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { AppFooterComponent } from '../../layout/app-footer.component';
import { PublicHeaderComponent } from '../../layout/public-header.component';
import { DEFAULT_AUTH_CONTENT } from '../config/auth.defaults';
import type { AuthPageContent, AuthSubmission } from '../../models/auth.models';

@Component({
  imports: [
    FormField,
    AppFooterComponent,
    PublicHeaderComponent,
    RouterLink,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
  selector: 'app-auth',
  styleUrl: './auth.component.css',
  templateUrl: './auth.component.html',
})
export class AuthComponent {
  private static nextFormId = 0;

  readonly content = input<AuthPageContent>(DEFAULT_AUTH_CONTENT);
  @Input() statusMessage = '';
  @Input() submitting = false;
  @Output() submitted = new EventEmitter<AuthSubmission>();

  protected readonly formId = `auth-${AuthComponent.nextFormId++}`;
  protected readonly credentials = signal({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    rememberMe: false,
    acceptTerms: false,
  });
  protected readonly authForm = form(this.credentials, (path) => {
    required(path.name, {
      message: 'Please enter your name.',
      when: () => this.content().mode === 'sign-up',
    });
    required(path.email, { message: 'Please enter your email address.' });
    email(path.email, { message: 'Enter a valid email address.' });
    required(path.password, { message: 'Please enter your password.' });
    required(path.confirmPassword, {
      message: 'Please confirm your password.',
      when: () => this.content().mode === 'sign-up',
    });
    validate(path.confirmPassword, ({ value }) =>
      this.content().mode === 'sign-up' &&
      value() !== this.credentials().password
        ? { kind: 'passwordMismatch', message: 'Passwords do not match.' }
        : undefined,
    );
    required(path.acceptTerms, {
      message: 'Please accept the terms to create an account.',
      when: () => this.content().mode === 'sign-up',
    });
  });
  protected readonly showPassword = signal(false);
  protected readonly showConfirmPassword = signal(false);
  protected readonly attempted = signal(false);

  protected get nameId(): string {
    return `${this.formId}-name`;
  }

  protected get emailId(): string {
    return `${this.formId}-email`;
  }

  protected get passwordId(): string {
    return `${this.formId}-password`;
  }

  protected get confirmPasswordId(): string {
    return `${this.formId}-confirm-password`;
  }

  protected get progressValue(): number {
    return Math.min(100, Math.max(0, this.content().progress));
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.attempted.set(true);
    this.authForm().markAsTouched();

    if (this.authForm().invalid()) {
      return;
    }

    const credentials = this.credentials();
    if (this.content().mode === 'sign-up') {
      this.submitted.emit({
        mode: 'sign-up',
        name: credentials.name,
        email: credentials.email,
        password: credentials.password,
        confirmPassword: credentials.confirmPassword,
        acceptTerms: credentials.acceptTerms,
      });
      return;
    }

    this.submitted.emit({
      mode: 'sign-in',
      email: credentials.email,
      password: credentials.password,
      rememberMe: credentials.rememberMe,
    });
  }
}
