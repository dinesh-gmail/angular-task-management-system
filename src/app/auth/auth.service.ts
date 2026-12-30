import { HttpErrorResponse } from '@angular/common/http';
import {
  AuthFlowType,
  InitiateAuthCommand,
  InitiateAuthCommandOutput,
  RespondToAuthChallengeCommand,
  RespondToAuthChallengeCommandOutput,
  SignUpCommand,
  SignUpCommandOutput,
} from '@aws-sdk/client-cognito-identity-provider';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, from, map, Observable, throwError } from 'rxjs';
import { AUTH_API_BASE_URL, COGNITO_CLIENT_ID, COGNITO_IDENTITY_PROVIDER_CLIENT } from './auth.config';
import type { AuthUser, SignInRequest, SignUpRequest } from '../models/auth.models';

export const AUTH_SESSION_STORAGE_KEY = 'taskflow.auth.session';

interface AuthSession {
  accessToken: string;
  idToken: string;
  refreshToken?: string;
  user: AuthUser;
}

interface PendingChallenge {
  challengeName: string;
  session: string;
  username: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly cognitoClient = inject(COGNITO_IDENTITY_PROVIDER_CLIENT);
  readonly apiBaseUrl = inject(AUTH_API_BASE_URL);
  private readonly initialSession = this.readSession();
  readonly accessToken = signal<string | null>(this.initialSession?.accessToken ?? null);
  readonly idToken = signal<string | null>(this.initialSession?.idToken ?? null);
  readonly user = signal<AuthUser | null>(this.initialSession?.user ?? null);
  readonly challengeName = signal<string | null>(null);
  private pendingChallenge: PendingChallenge | null = null;
  readonly isAuthenticated = computed(() => Boolean(this.idToken() && this.user()));

  signIn(credentials: SignInRequest): Observable<void> {
    this.challengeName.set(null);
    this.pendingChallenge = null;
    const command = new InitiateAuthCommand({
      AuthFlow: AuthFlowType.USER_PASSWORD_AUTH,
      ClientId: COGNITO_CLIENT_ID,
      AuthParameters: {
        USERNAME: credentials.email,
        PASSWORD: credentials.password,
      },
    });

    return from(this.cognitoClient.send(command)).pipe(
      map((response) => this.acceptCognitoResponse(response, credentials.email)),
      catchError((error: unknown) => {
        console.error('Cognito sign-in failed', error);
        return throwError(() => error);
      }),
    );
  }

  respondToChallenge(answer: string): Observable<void> {
    const challenge = this.pendingChallenge;
    if (!challenge) {
      return throwError(() => new Error('There is no pending authentication challenge.'));
    }

    const challengeResponses: Record<string, string> = {
      USERNAME: challenge.username,
    };

    if (challenge.challengeName === 'NEW_PASSWORD_REQUIRED') {
      challengeResponses['NEW_PASSWORD'] = answer;
    } else if (challenge.challengeName === 'SMS_MFA') {
      challengeResponses['SMS_MFA_CODE'] = answer;
    } else if (challenge.challengeName === 'SOFTWARE_TOKEN_MFA') {
      challengeResponses['SOFTWARE_TOKEN_MFA_CODE'] = answer;
    } else {
      challengeResponses['ANSWER'] = answer;
    }

    const command = new RespondToAuthChallengeCommand({
      ChallengeName: challenge.challengeName as never,
      ChallengeResponses: challengeResponses,
      ClientId: COGNITO_CLIENT_ID,
      Session: challenge.session,
    });

    return from(this.cognitoClient.send(command)).pipe(
      map((response) => this.acceptCognitoChallengeResponse(response, challenge.username)),
      catchError((error: unknown) => {
        console.error('Cognito challenge response failed', error);
        return throwError(() => error);
      }),
    );
  }

  signUp(details: SignUpRequest): Observable<void> {
    const [givenName, ...remainingNameParts] = details.fullName.trim().split(/\s+/);
    const familyName = remainingNameParts.join(' ') || givenName;

    const command = new SignUpCommand({
      ClientId: COGNITO_CLIENT_ID,
      Username: details.email,
      Password: details.password,
      UserAttributes: [
        { Name: 'email', Value: details.email },
        { Name: 'name', Value: details.fullName },
        { Name: 'given_name', Value: givenName },
        { Name: 'family_name', Value: familyName },
      ],
    });

    return from(this.cognitoClient.send(command)).pipe(
      map((response) => this.acceptCognitoSignUp(response)),
    );
  }

  private acceptCognitoSignUp(response: SignUpCommandOutput): void {
    if (response.UserConfirmed === false) {
      return;
    }
  }

  signOut(): void {
    sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    this.accessToken.set(null);
    this.idToken.set(null);
    this.user.set(null);
    this.challengeName.set(null);
    this.pendingChallenge = null;
  }

  private acceptCognitoResponse(
    response: InitiateAuthCommandOutput,
    fallbackEmail: string,
  ): void {
    const authenticationResult = response.AuthenticationResult;
    if (response.ChallengeName) {
      if (!response.Session) {
        throw new Error('Cognito did not return a session for the authentication challenge.');
      }
      this.pendingChallenge = {
        challengeName: response.ChallengeName,
        session: response.Session,
        username: fallbackEmail,
      };
      this.challengeName.set(response.ChallengeName);
      return;
    }

    if (
      !authenticationResult ||
      typeof authenticationResult.AccessToken !== 'string' ||
      authenticationResult.AccessToken.length === 0 ||
      typeof authenticationResult.IdToken !== 'string' ||
      authenticationResult.IdToken.length === 0
    ) {
      throw new Error('Cognito did not return valid authentication tokens.');
    }

    this.completeAuthentication(authenticationResult, fallbackEmail);
  }

  private acceptCognitoChallengeResponse(
    response: RespondToAuthChallengeCommandOutput,
    fallbackEmail: string,
  ): void {
    if (response.ChallengeName) {
      if (!response.Session) {
        throw new Error('Cognito did not return a session for the next authentication challenge.');
      }
      this.pendingChallenge = {
        challengeName: response.ChallengeName,
        session: response.Session,
        username: fallbackEmail,
      };
      this.challengeName.set(response.ChallengeName);
      return;
    }

    if (!response.AuthenticationResult) {
      throw new Error('Cognito did not return a completed authentication result.');
    }

    this.completeAuthentication(response.AuthenticationResult, fallbackEmail);
  }

  private completeAuthentication(
    authenticationResult: NonNullable<
      RespondToAuthChallengeCommandOutput['AuthenticationResult']
    >,
    fallbackEmail: string,
  ): void {
    if (
      typeof authenticationResult.AccessToken !== 'string' ||
      authenticationResult.AccessToken.length === 0 ||
      typeof authenticationResult.IdToken !== 'string' ||
      authenticationResult.IdToken.length === 0
    ) {
      throw new Error('Cognito did not return valid authentication tokens.');
    }

    const claims = this.decodeJwtClaims(authenticationResult.IdToken);
    const email =
      typeof claims['email'] === 'string' ? claims['email'] : fallbackEmail;
    const fullName =
      typeof claims['name'] === 'string'
        ? claims['name']
        : typeof claims['given_name'] === 'string'
          ? claims['given_name']
          : email;

    const session: AuthSession = {
      accessToken: authenticationResult.AccessToken,
      idToken: authenticationResult.IdToken,
      refreshToken:
        typeof authenticationResult.RefreshToken === 'string'
          ? authenticationResult.RefreshToken
          : undefined,
      user: {
        id: typeof claims['sub'] === 'string' ? claims['sub'] : undefined,
        fullName,
        email,
      },
    };
    sessionStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(session));
    this.accessToken.set(session.accessToken);
    this.idToken.set(session.idToken);
    this.user.set(session.user);
    this.pendingChallenge = null;
    this.challengeName.set(null);
  }

  private decodeJwtClaims(token: string): Record<string, unknown> {
    const encodedPayload = token.split('.')[1];
    if (!encodedPayload) {
      throw new Error('Cognito did not return a valid ID token.');
    }

    const base64 = encodedPayload.replace(/-/g, '+').replace(/_/g, '/');
    const payload = atob(base64);
    return JSON.parse(payload) as Record<string, unknown>;
  }

  private readSession(): AuthSession | null {
    const serialized = sessionStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (!serialized) {
      return null;
    }

    try {
      const session: unknown = JSON.parse(serialized);
      if (
        typeof session === 'object' &&
        session !== null &&
        'accessToken' in session &&
        typeof session.accessToken === 'string' &&
        session.accessToken.length > 0 &&
        'idToken' in session &&
        typeof session.idToken === 'string' &&
        session.idToken.length > 0 &&
        'user' in session &&
        typeof session.user === 'object' &&
        session.user !== null &&
        'fullName' in session.user &&
        typeof session.user.fullName === 'string' &&
        'email' in session.user &&
        typeof session.user.email === 'string'
      ) {
        return {
          accessToken: session.accessToken,
          idToken: session.idToken,
          refreshToken:
            'refreshToken' in session && typeof session.refreshToken === 'string'
              ? session.refreshToken
              : undefined,
          user: {
            id:
              'id' in session.user && typeof session.user.id === 'string'
                ? session.user.id
                : undefined,
            fullName: session.user.fullName,
            email: session.user.email,
          },
        };
      }
    } catch {
      sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
      return null;
    }

    sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    return null;
  }
}

export function getAuthErrorMessage(error: unknown, action: string, apiBaseUrl: string): string {
  if (typeof error === 'object' && error !== null) {
    const cognitoError = error as {
      name?: unknown;
      message?: unknown;
      $metadata?: { httpStatusCode?: unknown };
    };
    if (typeof cognitoError.message === 'string' && cognitoError.message.trim()) {
      return cognitoError.message;
    }
    if (typeof cognitoError.name === 'string' && cognitoError.name.trim()) {
      return `${action} failed: ${cognitoError.name}`;
    }
  }

  if (error instanceof HttpErrorResponse) {
    const body = error.error;
    if (typeof body === 'string' && body.trim()) {
      return body;
    }
    if (typeof body === 'object' && body !== null) {
      if ('message' in body && typeof body.message === 'string' && body.message.trim()) {
        return body.message;
      }
      if ('error' in body && typeof body.error === 'string' && body.error.trim()) {
        return body.error;
      }
    }

    if (error.status === 0) {
      return `Unable to reach the authentication server at ${apiBaseUrl}.`;
    }

    return `${action} failed (HTTP ${error.status}).`;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return `${action} failed. Please try again.`;
}
