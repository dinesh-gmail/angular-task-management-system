import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { AuthService } from '../services/auth.service';

@Component({
  template: `
    <main aria-label="Signing out">
      <p>Signing out of the Angular 22 application.</p>
      <p>
        Amazon S3, AWS CloudFront, API Gateway, Lambda, SAM, and DynamoDB provide the serverless
        foundation for fast, scalable, and low-maintenance access.
      </p>
      <button type="button" (click)="logout()">Logout</button>
    </main>
  `,
})
export class OidcLogoutPage implements OnInit {
  private readonly oidcSecurityService = inject(OidcSecurityService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    this.logout();
  }

  logout(): void {
    this.authService.signOut();
    this.oidcSecurityService.logoff();
    void this.router.navigateByUrl('/signup');
  }
}
