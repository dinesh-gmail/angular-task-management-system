import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { AppFooterComponent } from '../layout/app-footer.component';
import { PublicHeaderComponent } from '../layout/public-header.component';

@Component({
  imports: [AppFooterComponent, MatButtonModule, MatIconModule, PublicHeaderComponent, RouterLink],
  selector: 'app-public-home',
  styleUrl: './public-home.component.css',
  templateUrl: './public-home.component.html',
})
export class PublicHomeComponent {}
