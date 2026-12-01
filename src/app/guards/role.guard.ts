
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import type { RolUsuario } from '../models/usuario.model';

export const roleGuard: CanActivateFn = (route) => {

  const auth = inject(AuthService);
  const router = inject(Router);

  // Comprobar si existe una sesión activa
  if (!auth.autenticado()) {
    return router.createUrlTree(['/login']);
  }

  // Obtener los roles permitidos para la ruta
  const rolesPermitidos = route.data['roles'] as
    RolUsuario[] | undefined;

  // Obtener el rol del usuario actual
  const rolActual = auth.rolUsuario();

  // Comprobar si el usuario tiene permiso
  if (rolActual && rolesPermitidos?.includes(rolActual)) {
    return true;
  }

  // Si no tiene permiso, regresar al inicio
  return router.createUrlTree(['/inicio']);
};
