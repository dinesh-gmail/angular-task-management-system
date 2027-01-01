import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../auth/services/auth.service';

@Component({
  imports: [MatButtonModule, MatIconModule, RouterLink, RouterLinkActive],
  selector: 'app-header',
  styleUrl: './app-header.component.css',
  templateUrl: './app-header.component.html',
})
export class AppHeaderComponent {
  protected readonly authService = inject(AuthService);
  protected readonly initials = computed(() => {
    const fullName = this.authService.user()?.fullName.trim();
    return fullName
      ? fullName
          .split(/\s+/)
          .slice(0, 2)
          .map((part) => part[0])
          .join('')
          .toUpperCase()
      : 'U';
  });
}
