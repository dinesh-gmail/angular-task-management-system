import { Component, inject, OnInit } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { OidcSecurityService } from 'angular-auth-oidc-client';

@Component({
  template: `
    <ng-template #noAuth>
      <button type="button" (click)="login()">Login</button>
      <hr />
    </ng-template>

    <ng-container *ngTemplateOutlet="noAuth"></ng-container>
  `,
  imports: [NgTemplateOutlet],
})
export class OidcLoginPage implements OnInit {
  private readonly oidcSecurityService = inject(OidcSecurityService);

  ngOnInit(): void {
    this.login();
  }

  login(): void {
    this.oidcSecurityService.authorize();
  }
}
