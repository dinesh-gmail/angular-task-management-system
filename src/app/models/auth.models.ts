export type AuthMode = 'sign-in' | 'sign-up';

export interface AuthCredentials {
  mode: 'sign-in';
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface AuthSignUpDetails {
  mode: 'sign-up';
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
}

export type AuthSubmission = AuthCredentials | AuthSignUpDetails;

export interface SignInRequest {
  email: string;
  password: string;
}

export interface AuthUser {
  id?: string;
  fullName: string;
  email: string;
}

export interface SignUpRequest {
  fullName: string;
  email: string;
  password: string;
  agreeToTermsAndPrivacy: boolean;
}

export interface SignInResponse {
  accessToken: string;
  idToken: string;
  refreshToken?: string;
  user: AuthUser;
}

export interface AuthPreviewTask {
  title: string;
  assignee: string;
  avatarTone: 'peach' | 'lilac' | 'mint';
  completed?: boolean;
  detail?: string;
}

export interface AuthPageContent {
  mode: AuthMode;
  brandName: string;
  brandHref: string;
  eyebrow: string;
  heading: string;
  description: string;
  nameLabel: string;
  namePlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  confirmPasswordLabel: string;
  confirmPasswordPlaceholder: string;
  forgotPasswordLabel: string;
  forgotPasswordHref: string;
  rememberLabel: string;
  acceptTermsLabel: string;
  submitLabel: string;
  switchPrompt: string;
  switchLabel: string;
  switchHref: string;
  copyright: string;
  privacyHref: string;
  termsHref: string;
  panelEyebrow: string;
  panelHeading: string;
  panelDescription: string;
  previewLabel: string;
  previewHeading: string;
  previewTasks: AuthPreviewTask[];
  progressLabel: string;
  progress: number;
  testimonial: string;
  testimonialAuthor: string;
  testimonialRole: string;
  panelFooter: string;
  panelPage: string;
}
