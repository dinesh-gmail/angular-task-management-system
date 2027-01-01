import { Component, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { AuthService } from '../auth/services/auth.service';

@Component({
  imports: [MatButtonModule, MatIconModule, RouterLink],
  selector: 'app-public-header',
  styleUrl: './public-header.component.css',
  templateUrl: './public-header.component.html',
})
export class PublicHeaderComponent {
  protected readonly authService = inject(AuthService);
  readonly brandName = input('Dinesh Kumar Sahoo');
  readonly brandHref = input('/');
}
