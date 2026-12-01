
import type { Usuario } from '../models/usuario.model';

// Usuarios ficticios para la autenticación sin backend.
export const USUARIOS_MOCK: readonly Usuario[] = [
  {
    id: 'padre-001',
    nombre: 'Carlos Pérez',
    rol: 'padre',
    correo: 'padre@edukids.com',
    clave: '123456',
  },
  {
    id: 'padre-002',
    nombre: 'Laura Torres',
    rol: 'padre',
    correo: 'padre2@edukids.com',
    clave: 'demo2026',
  },
  {
    id: 'maestro-001',
    nombre: 'María González',
    rol: 'maestro',
    correo: 'maestro@edukids.com',
    clave: '123456',
  },
  {
    id: 'maestro-002',
    nombre: 'Andrés López',
    rol: 'maestro',
    correo: 'maestro2@edukids.com',
    clave: 'demo2026',
  },
  {
    id: 'alumno-001',
    nombre: 'Mateo',
    rol: 'alumno',
    pin: '⭐🐱🌈⚽',
  },
  {
    id: 'alumno-002',
    nombre: 'Sofía',
    rol: 'alumno',
    pin: '🐸🚀⭐🐱',
  },
];
