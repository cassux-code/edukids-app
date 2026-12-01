
import { AuthService } from './auth.service';
import { USUARIOS_MOCK } from '../data/usuarios.mock';

import type {
  UsuarioAdulto,
  UsuarioAlumno
} from '../models/usuario.model';

const CLAVE_SESION = 'edukids_sesion';

describe('AuthService', () => {

  let auth: AuthService;

  beforeEach(() => {

    sessionStorage.removeItem(CLAVE_SESION);

    auth = new AuthService();
  });

  afterEach(() => {

    sessionStorage.removeItem(CLAVE_SESION);
  });

  // Prueba 1: Estado inicial

  it('debe iniciar sin una sesión activa', () => {

    expect(auth.autenticado()).toBe(false);
    expect(auth.rolUsuario()).toBeNull();
    expect(auth.idUsuario()).toBeNull();

  });

  // Prueba 2: Acceso de adultos

  it('debe permitir el acceso de padres y maestros', () => {

    expect(
      auth.loginAdulto(' PADRE@EDUKIDS.COM ', '123456')
    ).toBe(true);

    expect(auth.nombreUsuario()).toBe('Carlos Pérez');
    expect(auth.idUsuario()).toBe('padre-001');
    expect(auth.tieneRol('padre')).toBe(true);

    auth.logout();

    expect(
      auth.loginAdulto('maestro@edukids.com', '123456')
    ).toBe(true);

    expect(auth.tieneRol('maestro')).toBe(true);

  });

  // Prueba 3: Validación de roles

  it('debe validar el rol esperado del usuario', () => {

    expect(
      auth.loginAdulto(
        'padre@edukids.com',
        '123456',
        'maestro'
      )
    ).toBe(false);

    expect(auth.autenticado()).toBe(false);

    expect(
      auth.loginAdulto(
        'maestro@edukids.com',
        '123456',
        'maestro'
      )
    ).toBe(true);

  });

  // Prueba 4: Credenciales incorrectas

  it('debe rechazar credenciales incorrectas', () => {

    expect(
      auth.loginAdulto(
        'padre@edukids.com',
        'incorrecta'
      )
    ).toBe(false);

    expect(
      auth.loginAdulto(
        'nadie@edukids.com',
        '123456'
      )
    ).toBe(false);

    expect(
      auth.loginAlumno('⭐🐱🌈')
    ).toBe(false);

    expect(auth.autenticado()).toBe(false);

    expect(
      sessionStorage.getItem(CLAVE_SESION)
    ).toBeNull();

  });

  // Prueba 5: Identificación individual

  it('debe autenticar a todos los usuarios simulados', () => {

    for (const usuario of USUARIOS_MOCK) {

      auth.logout();

      const exito = usuario.rol === 'alumno'
        ? auth.loginAlumno(usuario.pin)
        : auth.loginAdulto(
            usuario.correo,
            usuario.clave
          );

      expect(exito).toBe(true);

      expect(auth.usuarioActual()).toEqual({
        id: usuario.id,
        nombre: usuario.nombre,
        rol: usuario.rol
      });
    }

  });

  // Prueba 6: Identificadores únicos

  it('debe utilizar identificadores y accesos únicos', () => {

    const adultos = USUARIOS_MOCK.filter(
      (u): u is UsuarioAdulto =>
        u.rol !== 'alumno'
    );

    const alumnos = USUARIOS_MOCK.filter(
      (u): u is UsuarioAlumno =>
        u.rol === 'alumno'
    );

    expect(
      new Set(
        USUARIOS_MOCK.map(u => u.id)
      ).size
    ).toBe(USUARIOS_MOCK.length);

    expect(
      new Set(
        adultos.map(u => u.correo)
      ).size
    ).toBe(adultos.length);

    expect(
      new Set(
        alumnos.map(u => u.pin)
      ).size
    ).toBe(alumnos.length);

  });

  // Prueba 7: Persistencia de sesión

  it('debe guardar y restaurar correctamente la sesión', () => {

    auth.loginAdulto(
      'maestro@edukids.com',
      '123456'
    );

    expect(
      JSON.parse(
        sessionStorage.getItem(CLAVE_SESION)!
      )
    ).toEqual({
      version: 1,
      usuarioId: 'maestro-001',
      ultimaActividad: expect.any(Number)
    });

    const restaurado = new AuthService();

    expect(restaurado.isLoggedIn()).toBe(true);

    expect(restaurado.nombreUsuario())
      .toBe('María González');

    expect(restaurado.rolUsuario())
      .toBe('maestro');

  });

  // Prueba 8: Identidad original

  it('debe ignorar nombres y roles adicionales almacenados', () => {

    sessionStorage.setItem(
      CLAVE_SESION,
      JSON.stringify({
        version: 1,
        usuarioId: 'alumno-001',
        nombre: 'Falso',
        rol: 'maestro'
      })
    );

    const restaurado = new AuthService();

    expect(restaurado.nombreUsuario())
      .toBe('Mateo');

    expect(restaurado.rolUsuario())
      .toBe('alumno');

  });

  // Prueba 9: Validación de sesiones

  it('debe descartar sesiones inválidas o desconocidas', () => {

    const sesionesInvalidas = [
      '{',
      'null',
      '[]',
      '{"nombre":"Alumno","rol":"alumno"}',
      '{"version":2,"usuarioId":"padre-001"}',
      '{"version":1,"usuarioId":15}',
      '{"version":1,"usuarioId":"desconocido"}',
      '{"version":1,"usuarioId":"alumno-001","ultimaActividad":-1}',
      '{"version":1,"usuarioId":"alumno-001","ultimaActividad":"incorrecta"}'
    ];

    for (const raw of sesionesInvalidas) {

      sessionStorage.setItem(
        CLAVE_SESION,
        raw
      );

      expect(
        new AuthService().autenticado()
      ).toBe(false);

      expect(
        sessionStorage.getItem(CLAVE_SESION)
      ).toBeNull();
    }

  });

  // Prueba 10: Cierre de sesión

  it('debe eliminar correctamente la sesión activa', () => {

    auth.loginAlumno('⭐🐱🌈⚽');

    auth.logout();

    expect(auth.autenticado()).toBe(false);
    expect(auth.nombreUsuario()).toBe('');
    expect(auth.rolUsuario()).toBeNull();
    expect(auth.idUsuario()).toBeNull();

    expect(
      sessionStorage.getItem(CLAVE_SESION)
    ).toBeNull();

    expect(
      new AuthService().autenticado()
    ).toBe(false);

  });

  // Prueba 11: Sesiones expiradas

  it('debe rechazar una sesión expirada', () => {

    sessionStorage.setItem(
      CLAVE_SESION,
      JSON.stringify({
        version: 1,
        usuarioId: 'alumno-001',
        ultimaActividad: Date.now() - 16 * 60_000
      })
    );

    const restaurado = new AuthService();

    expect(restaurado.autenticado())
      .toBe(false);

    expect(
      sessionStorage.getItem(CLAVE_SESION)
    ).toBeNull();

  });

  // Prueba 12: Tiempo restante de sesión

  it('debe conservar el tiempo de una sesión al restaurarla', () => {

    sessionStorage.setItem(
      CLAVE_SESION,
      JSON.stringify({
        version: 1,
        usuarioId: 'alumno-001',
        ultimaActividad: Date.now() - 5 * 60_000
      })
    );

    const restaurado = new AuthService();

    expect(restaurado.autenticado())
      .toBe(true);

    expect(
      restaurado.tiempoRestanteSesion()
    ).toBeLessThanOrEqual(10 * 60_000);

    expect(
      restaurado.tiempoRestanteSesion()
    ).toBeGreaterThan(0);

  });

  // Prueba 13: Renovación de sesión

  it('debe renovar el tiempo al registrar actividad', () => {

    sessionStorage.setItem(
      CLAVE_SESION,
      JSON.stringify({
        version: 1,
        usuarioId: 'alumno-001',
        ultimaActividad: Date.now() - 5 * 60_000
      })
    );

    const restaurado = new AuthService();

    const tiempoAnterior =
      restaurado.tiempoRestanteSesion();

    restaurado.registrarActividad();

    expect(
      restaurado.tiempoRestanteSesion()
    ).toBeGreaterThan(tiempoAnterior);

  });

});

