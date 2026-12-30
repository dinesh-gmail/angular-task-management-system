import { HttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { appConfig } from '../app.config';
import { AUTH_API_BASE_URL } from './auth.config';
import { AUTH_SESSION_STORAGE_KEY, AuthService } from './auth.service';
import { TASK_API_BASE_URL } from '../dashboard/task-api.service';

describe('authInterceptor', () => {
  let httpTesting: HttpTestingController;
  let authService: AuthService;
  let apiBaseUrl: string;
  let taskApiBaseUrl: string;

  beforeEach(() => {
    sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
      ],
    });

    httpTesting = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    apiBaseUrl = TestBed.inject(AUTH_API_BASE_URL);
    taskApiBaseUrl = TestBed.inject(TASK_API_BASE_URL);
  });

  afterEach(() => {
    httpTesting.verify();
    sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
  });

  it('adds the ID token to task API requests only', () => {
    authService.idToken.set('test-id-token');
    const client = TestBed.inject(HttpClient);
    client.get(`${apiBaseUrl}/profile`).subscribe();
    client.get(`${taskApiBaseUrl}/tasks`).subscribe();
    client.get('https://example.com/data').subscribe();

    const apiRequest = httpTesting.expectOne(`${apiBaseUrl}/profile`);
    const taskRequest = httpTesting.expectOne(`${taskApiBaseUrl}/tasks`);
    const externalRequest = httpTesting.expectOne('https://example.com/data');
    expect(apiRequest.request.headers.has('x-auth-token')).toBe(false);
    expect(taskRequest.request.headers.get('x-auth-token')).toBe('test-id-token');
    expect(taskRequest.request.headers.has('Authorization')).toBe(false);
    expect(externalRequest.request.headers.has('x-auth-token')).toBe(false);
    expect(externalRequest.request.headers.has('Authorization')).toBe(false);
    apiRequest.flush({});
    taskRequest.flush([]);
    externalRequest.flush({});
  });
});
