// app.routes.ts
import { Routes } from '@angular/router';
import { HomeComponent } from '../app/components/home/home';
import { LoginComponent } from '../app/components/login/login';
import { RegisterComponent } from '../app/components/register/register';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'turnos', loadComponent: () => import('../app/components/turnos-component/turnos-component').then(m => m.TurnosComponent) },
  { path: 'solicitar-turno', loadComponent: () => import('../app/components/solicitar-turno/solicitar-turno').then(m => m.SolicitarTurnoComponent) },
  { path: 'inhouse-admin', loadComponent: () => import('../app/components/inhouse-admin-component/inhouse-admin-component').then(m => m.InhouseAdminComponent) },
  { path: 'mi-perfil', loadComponent: () => import('../app/components/mi-perfil/mi-perfil').then(m => m.MiPerfil) },
  { path: '**', redirectTo: '' } 
];
