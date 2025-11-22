// app.routes.ts (o similar)
import { Routes } from '@angular/router';
import { Home } from './common/components/home/home';
import { Form } from './common/components/form/form';

export const routes: Routes = [
  { path: 'home', component: Home },
  { path: 'form', component: Form },
  { path: '', redirectTo: '/home', pathMatch: 'full' },
];
