// app.routes.ts (o similar)
import { Routes } from '@angular/router';
import { Home } from './common/components/home/home';
import { Form } from './common/components/form/form';
import { Results } from './common/components/results/results';

export const routes: Routes = [
  { path: '', redirectTo: '/home', pathMatch: 'full' },
  { path: 'home', component: Home },
  { path: 'form', component: Form },
  { path: 'results', component: Results },
];
