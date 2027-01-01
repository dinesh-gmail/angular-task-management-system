import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { MatCheckboxHarness } from '@angular/material/checkbox/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { appConfig } from '../../app.config';
import { DEFAULT_AUTH_CONTENT, SIGN_UP_AUTH_CONTENT } from '../config/auth.defaults';
import { AuthComponent } from './auth.component';

describe('AuthComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AuthComponent],
      providers: appConfig.providers,
    }).compileComponents();
  });

  it('should render configurable sign-in content', () => {
    const fixture = TestBed.createComponent(AuthComponent);
    fixture.componentRef.setInput('content', {
      ...DEFAULT_AUTH_CONTENT,
      brandName: 'Northstar',
      heading: 'Welcome back, Maya.',
    });
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Welcome back, Maya.');
    expect(compiled.querySelector('.brand')?.textContent).toContain('Northstar');
    expect(compiled.querySelector('mat-form-field')).toBeTruthy();
  });

  it('should allow the password to be shown and hidden', () => {
    const fixture = TestBed.createComponent(AuthComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    compiled.querySelector<HTMLButtonElement>('[aria-label="Show password"]')?.click();
    fixture.detectChanges();
    expect(compiled.querySelector<HTMLInputElement>('input[type="text"]')?.type).toBe('text');

    compiled.querySelector<HTMLButtonElement>('[aria-label="Hide password"]')?.click();
    fixture.detectChanges();
    expect(compiled.querySelector<HTMLInputElement>('input[type="password"]')?.type).toBe('password');
  });

  it('should show required field errors after an empty submission', async () => {
    const fixture = TestBed.createComponent(AuthComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    compiled.querySelector<HTMLButtonElement>('.submit-button')?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(compiled.querySelectorAll('mat-error').length).toBe(2);
  });

  it('should emit credentials after valid details are submitted', async () => {
    const fixture = TestBed.createComponent(AuthComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const email = await loader.getHarness(MatInputHarness.with({ selector: 'input[type="email"]' }));
    const password = await loader.getHarness(
      MatInputHarness.with({ selector: 'input[type="password"]' }),
    );
    const rememberMe = await loader.getHarness(MatCheckboxHarness);
    let credentials: unknown;

    fixture.componentInstance.submitted.subscribe((value) => {
      credentials = value;
    });
    await email.setValue('hello@example.com');
    await password.setValue('secure-password');
    await rememberMe.check();
    compiled.querySelector<HTMLButtonElement>('.submit-button')?.click();
    await fixture.whenStable();

    expect(credentials).toEqual({
      mode: 'sign-in',
      email: 'hello@example.com',
      password: 'secure-password',
      rememberMe: true,
    });
  });

  it('should render the additional sign-up fields', () => {
    const fixture = TestBed.createComponent(AuthComponent);
    fixture.componentRef.setInput('content', SIGN_UP_AUTH_CONTENT);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('[data-auth-field="name"]')).toBeTruthy();
    expect(compiled.querySelector('[data-auth-field="confirm-password"]')).toBeTruthy();
    expect(compiled.textContent).toContain(SIGN_UP_AUTH_CONTENT.acceptTermsLabel);
  });

  it('should reject sign-up when passwords do not match', async () => {
    const fixture = TestBed.createComponent(AuthComponent);
    fixture.componentRef.setInput('content', SIGN_UP_AUTH_CONTENT);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const name = await loader.getHarness(MatInputHarness.with({ selector: '[data-auth-field="name"]' }));
    const email = await loader.getHarness(MatInputHarness.with({ selector: 'input[type="email"]' }));
    const password = await loader.getHarness(
      MatInputHarness.with({ selector: '[data-auth-field="password"]' }),
    );
    const confirmPassword = await loader.getHarness(
      MatInputHarness.with({ selector: '[data-auth-field="confirm-password"]' }),
    );
    let submitted = false;
    fixture.componentInstance.submitted.subscribe(() => {
      submitted = true;
    });

    await name.setValue('Alex Morgan');
    await email.setValue('alex@example.com');
    await password.setValue('secure-password');
    await confirmPassword.setValue('different-password');
    await loader.getHarness(MatCheckboxHarness).then((checkbox) => checkbox.check());
    compiled.querySelector<HTMLButtonElement>('.submit-button')?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(submitted).toBe(false);
    expect(compiled.textContent).toContain('Passwords do not match.');
  });

  it('should emit sign-up details after valid details are submitted', async () => {
    const fixture = TestBed.createComponent(AuthComponent);
    fixture.componentRef.setInput('content', SIGN_UP_AUTH_CONTENT);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const name = await loader.getHarness(MatInputHarness.with({ selector: '[data-auth-field="name"]' }));
    const email = await loader.getHarness(MatInputHarness.with({ selector: 'input[type="email"]' }));
    const password = await loader.getHarness(
      MatInputHarness.with({ selector: '[data-auth-field="password"]' }),
    );
    const confirmPassword = await loader.getHarness(
      MatInputHarness.with({ selector: '[data-auth-field="confirm-password"]' }),
    );
    let submission: unknown;

    fixture.componentInstance.submitted.subscribe((value) => {
      submission = value;
    });
    await name.setValue('Alex Morgan');
    await email.setValue('alex@example.com');
    await password.setValue('secure-password');
    await confirmPassword.setValue('secure-password');
    await loader.getHarness(MatCheckboxHarness).then((checkbox) => checkbox.check());
    compiled.querySelector<HTMLButtonElement>('.submit-button')?.click();
    await fixture.whenStable();

    expect(submission).toEqual({
      mode: 'sign-up',
      name: 'Alex Morgan',
      email: 'alex@example.com',
      password: 'secure-password',
      confirmPassword: 'secure-password',
      acceptTerms: true,
    });
  });
});
