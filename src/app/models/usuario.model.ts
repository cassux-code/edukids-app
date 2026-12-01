

export type RolAdulto = 'padre' | 'maestro';
export type RolUsuario = RolAdulto | 'alumno';

export interface UsuarioAutenticado {
  readonly id: string;
  readonly nombre: string;
  readonly rol: RolUsuario;
}

export interface UsuarioAdulto extends UsuarioAutenticado {
  readonly rol: RolAdulto;
  readonly correo: string;
  readonly clave: string;
}

export interface UsuarioAlumno extends UsuarioAutenticado {
  readonly rol: 'alumno';
  readonly pin: string;
  readonly avatar?: string;
}

export type Usuario = UsuarioAdulto | UsuarioAlumno;

export interface SesionGuardada {
  readonly version: 1;
  readonly usuarioId: string;
  readonly ultimaActividad?: number;
}
