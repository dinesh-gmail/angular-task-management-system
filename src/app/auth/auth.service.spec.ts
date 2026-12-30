import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { appConfig } from '../app.config';
import { COGNITO_IDENTITY_PROVIDER_CLIENT } from './auth.config';
import { AUTH_SESSION_STORAGE_KEY, AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let cognitoClient: { send: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    cognitoClient = { send: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        {
          provide: COGNITO_IDENTITY_PROVIDER_CLIENT,
          useValue: cognitoClient,
        },
      ],
    });

    TestBed.overrideProvider(COGNITO_IDENTITY_PROVIDER_CLIENT, {
      useValue: cognitoClient,
    });
  });

  afterEach(() => {
    sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
  });

  it('posts sign-in credentials and stores the token and user profile', async () => {
    service = TestBed.inject(AuthService);
    const idToken = `header.${btoa(
      JSON.stringify({ email: 'alex@example.com', name: 'Alex Morgan' }),
    )}.signature`;
    cognitoClient.send.mockResolvedValue({
      AuthenticationResult: {
        AccessToken: 'test-token',
        IdToken: idToken,
      },
    });
    await firstValueFrom(
      service.signIn({ email: 'alex@example.com', password: 'secure-password' }),
    );

    const command = cognitoClient.send.mock.calls[0]?.[0];
    expect(command).toBeDefined();
    expect(command.input).toMatchObject({
      AuthFlow: 'USER_PASSWORD_AUTH',
      ClientId: '7i4jt0l1hgbuojitn2mnnt0apu',
      AuthParameters: {
        USERNAME: 'alex@example.com',
        PASSWORD: 'secure-password',
      },
    });

    expect(service.accessToken()).toBe('test-token');
    expect(service.user()).toEqual({ fullName: 'Alex Morgan', email: 'alex@example.com' });
    expect(service.isAuthenticated()).toBe(true);
    expect(JSON.parse(sessionStorage.getItem(AUTH_SESSION_STORAGE_KEY) ?? '{}')).toEqual({
      accessToken: 'test-token',
      idToken,
      user: { fullName: 'Alex Morgan', email: 'alex@example.com' },
    });
  });

  it('answers a new-password challenge before accepting tokens', async () => {
    service = TestBed.inject(AuthService);
    const idToken = `header.${btoa(
      JSON.stringify({ email: 'alex@example.com', name: 'Alex Morgan' }),
    )}.signature`;
    cognitoClient.send
      .mockResolvedValueOnce({
        ChallengeName: 'NEW_PASSWORD_REQUIRED',
        Session: 'challenge-session',
      })
      .mockResolvedValueOnce({
        AuthenticationResult: {
          AccessToken: 'test-access-token',
          IdToken: idToken,
          RefreshToken: 'test-refresh-token',
        },
      });

    await firstValueFrom(
      service.signIn({ email: 'alex@example.com', password: 'temporary-password' }),
    );
    expect(service.challengeName()).toBe('NEW_PASSWORD_REQUIRED');

    await firstValueFrom(service.respondToChallenge('new-secure-password'));

    const challengeCommand = cognitoClient.send.mock.calls[1]?.[0];
    expect(challengeCommand.input).toMatchObject({
      ChallengeName: 'NEW_PASSWORD_REQUIRED',
      ClientId: '7i4jt0l1hgbuojitn2mnnt0apu',
      Session: 'challenge-session',
      ChallengeResponses: {
        USERNAME: 'alex@example.com',
        NEW_PASSWORD: 'new-secure-password',
      },
    });
    expect(service.challengeName()).toBeNull();
    expect(service.idToken()).toBe(idToken);
    expect(service.isAuthenticated()).toBe(true);
  });

  it('posts only the fields accepted by the sign-up endpoint', async () => {
    service = TestBed.inject(AuthService);
    cognitoClient.send.mockResolvedValue({ UserConfirmed: false });
    await firstValueFrom(
      service.signUp({
        fullName: 'Alex Morgan',
        email: 'alex@example.com',
        password: 'secure-password',
        agreeToTermsAndPrivacy: true,
      }),
    );

    const command = cognitoClient.send.mock.calls[0]?.[0];
    expect(command.input).toMatchObject({
      ClientId: '7i4jt0l1hgbuojitn2mnnt0apu',
      Username: 'alex@example.com',
      Password: 'secure-password',
      UserAttributes: [
        { Name: 'email', Value: 'alex@example.com' },
        { Name: 'name', Value: 'Alex Morgan' },
        { Name: 'given_name', Value: 'Alex' },
        { Name: 'family_name', Value: 'Morgan' },
      ],
    });
  });

  it('rejects sign-in responses without a non-empty access token', async () => {
    service = TestBed.inject(AuthService);
    cognitoClient.send.mockResolvedValue({
      AuthenticationResult: { AccessToken: '' },
    });
    await expect(
      firstValueFrom(service.signIn({ email: 'alex@example.com', password: 'secure-password' })),
    ).rejects.toBeInstanceOf(Error);
    expect(service.accessToken()).toBeNull();
  });

  it('clears the access token on sign-out', () => {
    service = TestBed.inject(AuthService);
    service.accessToken.set('test-token');
    service.user.set({ fullName: 'Alex Morgan', email: 'alex@example.com' });
    sessionStorage.setItem(
      AUTH_SESSION_STORAGE_KEY,
      JSON.stringify({
        accessToken: 'test-token',
        idToken: 'test-id-token',
        user: { fullName: 'Alex Morgan', email: 'alex@example.com' },
      }),
    );

    service.signOut();

    expect(service.accessToken()).toBeNull();
    expect(service.user()).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
    expect(sessionStorage.getItem(AUTH_SESSION_STORAGE_KEY)).toBeNull();
  });

  it('restores a valid session from storage after service initialization', () => {
    sessionStorage.setItem(
      AUTH_SESSION_STORAGE_KEY,
      JSON.stringify({
        accessToken: 'persisted-token',
        idToken: 'persisted-id-token',
        user: { fullName: 'Alex Morgan', email: 'alex@example.com' },
      }),
    );

    service = TestBed.inject(AuthService);

    expect(service.accessToken()).toBe('persisted-token');
    expect(service.idToken()).toBe('persisted-id-token');
    expect(service.user()).toEqual({ fullName: 'Alex Morgan', email: 'alex@example.com' });
    expect(service.isAuthenticated()).toBe(true);
  });
});
