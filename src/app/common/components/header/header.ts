import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [],
  templateUrl: './header.html',
  styleUrls: ['./header.css'],
})
export class Header {
  constructor(private router: Router) {}

  onButtonClick(): void {
    this.router.navigate(['/form']);
  }

  onLogoClick(): void {
    this.router.navigate(['/home']);
  }
}
