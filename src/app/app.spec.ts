import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AUTH_API_BASE_URL } from './auth/config/auth.config';
import { AuthService } from './auth/services/auth.service';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
import { appConfig } from './app.config';

describe('App', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: appConfig.providers,
    });
  });

  it('should render the router outlet', async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('router-outlet')).toBeTruthy();
  });

  it('should open the sign-up page at /signup', async () => {
    await TestBed.configureTestingModule({}).compileComponents();

    const harness = await RouterTestingHarness.create('/signup');

    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(
      'Your next great thing starts here.',
    );
    expect(harness.routeNativeElement?.querySelector('app-public-header')).toBeTruthy();
    expect(harness.routeNativeElement?.querySelector('app-footer')).toBeTruthy();
    expect(harness.routeNativeElement?.querySelector('[data-auth-field="name"]')).toBeTruthy();
  });

  it('should open the public home page with account navigation', async () => {
    await TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { isAuthenticated: () => false } },
      ],
    }).compileComponents();

    const harness = await RouterTestingHarness.create('/');
    const page = harness.routeNativeElement;

    expect(page?.querySelector('app-public-header')).toBeTruthy();
    expect(page?.querySelector('app-footer')).toBeTruthy();
    expect(page?.querySelector('h1')?.textContent).toContain('serverless AWS');
    expect(page?.querySelector('app-public-header a[href="/login"]')?.textContent).toContain('Login');
    expect(page?.querySelector('app-public-header a[href="/logout"]')).toBeNull();
    expect(page?.querySelector('app-public-header a[href="/signup"]')?.textContent).toContain('Sign up');
  });

  it('should show log out in the public navigation when authenticated', async () => {
    await TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { isAuthenticated: () => true } },
      ],
    }).compileComponents();

    const harness = await RouterTestingHarness.create('/');

    expect(harness.routeNativeElement?.querySelector('app-public-header a[href="/login"]')).toBeTruthy();
    expect(harness.routeNativeElement?.querySelector('app-public-header a[href="/signup"]')).toBeTruthy();
    expect(
      harness.routeNativeElement?.querySelector('app-public-header a[href="/logout"]')?.textContent,
    ).toContain('Log out');
  });

  it('should load the OIDC logout page', async () => {
    await TestBed.configureTestingModule({}).compileComponents();
    const harness = await RouterTestingHarness.create('/logout');

    expect(harness.routeNativeElement?.querySelector('button')?.textContent).toContain('Logout');
  });

  it('should show a confirmation after sign-up redirects to sign-in', async () => {
    await TestBed.configureTestingModule({}).compileComponents();

    const harness = await RouterTestingHarness.create('/login?registered=true');

    expect(harness.routeNativeElement?.querySelector('.form-message')?.textContent).toContain(
      'Your account is ready. Please sign in.',
    );
  });

  it('should show a not-found page for an unmatched route', async () => {
    await TestBed.configureTestingModule({}).compileComponents();

    const harness = await RouterTestingHarness.create('/this-page-does-not-exist');

    expect(harness.routeNativeElement?.querySelector('.not-found-content')).toBeTruthy();
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(
      'Looks like this page took a detour.',
    );
    expect(harness.routeNativeElement?.querySelector('app-footer')).toBeTruthy();
  });

  it('should open the sign-in page at /login', async () => {
    await TestBed.configureTestingModule({}).compileComponents();

    const harness = await RouterTestingHarness.create('/login');

    expect(harness.routeNativeElement?.querySelector('app-public-header')).toBeTruthy();
    expect(harness.routeNativeElement?.querySelector('app-footer')).toBeTruthy();
    expect(harness.routeNativeElement?.querySelector('[data-auth-field="email"]')).toBeTruthy();
  });

  it('should open the dashboard with a header and footer', async () => {
    await TestBed.configureTestingModule({
      providers: [
        {
          provide: AuthService,
          useValue: {
            isAuthenticated: () => true,
            user: signal({ fullName: 'Dinesh Kumar Sahoo', email: 'dinesh@example.com' }),
          },
        },
      ],
    }).compileComponents();

    const harness = await RouterTestingHarness.create('/dashboard');
    const page = harness.routeNativeElement;

    expect(page?.querySelector('app-header')).toBeTruthy();
    expect(page?.querySelector('app-footer')).toBeTruthy();
    expect(page?.querySelector('#my-tasks')).toBeTruthy();
    expect(page?.querySelector('h1')?.textContent).toContain('Dinesh');
    expect(page?.querySelector('.profile-name')?.textContent).toContain('Dinesh Kumar Sahoo');
    expect(page?.querySelector('.profile-email')?.textContent).toContain('dinesh@example.com');
    expect(page?.querySelector('a.logout-button[href="/logout"]')).toBeTruthy();
  });

  it('should redirect unauthenticated users from the dashboard to sign-in', async () => {
    await TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { isAuthenticated: () => false, user: signal(null) } },
      ],
    }).compileComponents();

    const harness = await RouterTestingHarness.create('/dashboard');

    expect(harness.routeNativeElement?.querySelector('[data-auth-field="email"]')).toBeTruthy();
  });
});
