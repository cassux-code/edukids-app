
import { Routes } from '@angular/router';

import { LoginComponent } from './components/login/login.component';

import { authGuard } from './guards/auth.guard';
import { roleGuard } from './guards/role.guard';
import { guestGuard } from './guards/guest.guard';

import { InicioComponent } from './modules/inicio/inicio.component';

import { VocabularioComponent } from './modules/vocabularios/vocabulario.component';

import { EstudianteMatematicasComponent } from './modules/matematicas/estudiante-matematicas/estudiante-matematicas.component';

import { DocenteMatematicasComponent } from './modules/matematicas/docente-matematicas/docente-matematicas.component';

import { ArteSonidoComponent } from './modules/arte-sonido/arte-sonido.component';

import { DocenteArteComponent } from './modules/arte-sonido/docente-arte/docente-arte.component';

import { LogrosReportesComponent } from './modules/logros-reportes/logros-reportes.component';

import { PerfilesRolesComponent } from './modules/perfiles-roles/perfiles-roles.component';

export const routes: Routes = [

  // Ruta predeterminada
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },

  // Inicio de sesión
  {
    path: 'login',
    component: LoginComponent,
    canActivate: [guestGuard]
  },

  // Inicio general
  {
    path: 'inicio',
    component: InicioComponent,
    canActivate: [authGuard]
  },

  // ==========================
  // MÓDULOS PARA ALUMNOS
  // ==========================

  {
    path: 'vocabularios',
    component: VocabularioComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['alumno'] }
  },

  {
    path: 'estudiante-matematicas',
    component: EstudianteMatematicasComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['alumno'] }
  },

  {
    path: 'arte-sonido',
    component: ArteSonidoComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['alumno'] }
  },

  // ==========================
  // MÓDULOS PARA MAESTROS
  // ==========================

  {
    path: 'docente-matematicas',
    component: DocenteMatematicasComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['maestro'] }
  },

  { 
    path: 'docente-arte', 
    component: DocenteArteComponent, 
    canActivate: [authGuard, roleGuard],
    data: { roles: ['maestro'] }
  },

  {
    path: 'perfiles-roles',
    component: PerfilesRolesComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['maestro'] }
  },

  // ==========================
  // MÓDULOS PARA PADRES
  // ==========================

  {
    path: 'logros-reportes',
    component: LogrosReportesComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['padre'] }
  },

  {
  path: 'progreso',
  loadComponent: () =>
    import('./components/progreso-gamificacion/progreso-gamificacion.component')
      .then(m => m.ProgresoGamificacionComponent)
  },

  // Rutas inexistentes
  {
    path: '**',
    redirectTo: 'login'
  },

];
