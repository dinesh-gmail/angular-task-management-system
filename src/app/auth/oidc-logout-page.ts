import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { AuthService } from './auth.service';

@Component({
  template: `<button type="button" (click)="logout()">Logout</button>`,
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
    window.sessionStorage.clear();
    this.oidcSecurityService.logoff();
    void this.router.navigateByUrl('/signup');
  }
}
