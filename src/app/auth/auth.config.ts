import { InjectionToken } from '@angular/core';
import { CognitoIdentityProviderClient } from '@aws-sdk/client-cognito-identity-provider';
import { PassedInitialConfig } from 'angular-auth-oidc-client';

export const AUTH_API_BASE_URL = new InjectionToken<string>('AUTH_API_BASE_URL');
export const COGNITO_CLIENT_ID = '7i4jt0l1hgbuojitn2mnnt0apu';
export const COGNITO_REGION = 'us-east-2';
export const COGNITO_IDENTITY_PROVIDER_CLIENT =
  new InjectionToken<CognitoIdentityProviderClient>('COGNITO_IDENTITY_PROVIDER_CLIENT', {
    providedIn: 'root',
    factory: () => new CognitoIdentityProviderClient({ region: COGNITO_REGION }),
  });

export const authConfig: PassedInitialConfig = {
  config: {
    authority: 'https://cognito-idp.us-east-2.amazonaws.com/us-east-2_3SnEspCQ4',
    redirectUrl: 'https://d84l1y8p4kdic.cloudfront.net',
    clientId: COGNITO_CLIENT_ID,
    scope: 'phone openid email',
    responseType: 'code',
  },
};
