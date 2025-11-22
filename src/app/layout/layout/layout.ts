// src/app/common/components/layout/layout.ts
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router'; // 👈 1. Importa RouterOutlet
import { Header } from "../../common/components/header/header";
import { Footer } from "../../common/components/footer/footer";

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    Header,
    Footer
  ],
  templateUrl: './layout.html',
  styleUrls: ['./layout.css'],
})
export class Layout {

}
