import { UsuariosService, CLAVE_USUARIOS } from './usuarios.service';
import { AuthService } from './auth.service';

// Pruebas sobre datos ficticios del catálogo local.
describe('UsuariosService', () => {
  let usuarios: UsuariosService;
  let auth: AuthService;
  const nuevoAlumno = { rol: 'alumno' as const, nombre: 'Valentina', pin: '🌈🌈🐱⭐' };
  const nuevoPadre = { rol: 'padre' as const, nombre: 'Familia de prueba', correo: 'familia@edukids.com', clave: 'demo2026' };

  beforeEach(() => {
    localStorage.removeItem(CLAVE_USUARIOS);
    sessionStorage.removeItem('edukids_sesion');
    usuarios = new UsuariosService();
    auth = new AuthService(usuarios);
  });

  afterEach(() => {
    auth.logout();
    localStorage.removeItem(CLAVE_USUARIOS);
    sessionStorage.removeItem('edukids_sesion');
  });

  it('carga las cuentas originales sin exponer sus credenciales en el listado', () => {
    expect(usuarios.listado().length).toBe(6);
    for (const u of usuarios.listado()) {
      expect('clave' in u).toBe(false);
      expect('pin' in u).toBe(false);
    }
    expect(auth.loginAdulto('maestro@edukids.com', '123456', 'maestro')).toBe(true);
  });

  it('registra un alumno que puede ingresar con su PIN', () => {
    expect(usuarios.crear(nuevoAlumno).ok).toBe(true);
    expect(auth.loginAlumno(nuevoAlumno.pin)).toBe(true);
    expect(auth.nombreUsuario()).toBe('Valentina');
  });

  it('rechaza PIN duplicados, incompletos o con imágenes no admitidas', () => {
    expect(usuarios.crear({ ...nuevoAlumno, pin: '⭐🐱🌈⚽' }).ok).toBe(false);
    expect(usuarios.crear({ ...nuevoAlumno, pin: '⭐🐱🌈' }).ok).toBe(false);
    expect(usuarios.crear({ ...nuevoAlumno, pin: '⭐🐱🌈🍎' }).ok).toBe(false);
  });

  it('registra padres y rechaza correos duplicados sin importar mayúsculas', () => {
    expect(usuarios.crear(nuevoPadre).ok).toBe(true);
    expect(auth.loginAdulto(nuevoPadre.correo, nuevoPadre.clave, 'padre')).toBe(true);
    expect(usuarios.crear({ ...nuevoPadre, correo: ' FAMILIA@EDUKIDS.COM ' }).ok).toBe(false);
  });

  it('permite editar nombre y PIN sin cambiar el identificador', () => {
    usuarios.crear(nuevoAlumno);
    const id = usuarios.listado().find(u => u.nombre === nuevoAlumno.nombre)!.id;
    expect(usuarios.editar(id, { ...nuevoAlumno, nombre: 'Vale', pin: '🚀🚀🐸🐸' }).ok).toBe(true);
    expect(auth.loginAlumno(nuevoAlumno.pin)).toBe(false);
    expect(auth.loginAlumno('🚀🚀🐸🐸')).toBe(true);
    expect(auth.idUsuario()).toBe(id);
    expect(auth.nombreUsuario()).toBe('Vale');
  });

  it('conserva el PIN cuando se edita sin una nueva secuencia', () => {
    expect(usuarios.editar('alumno-001', { rol: 'alumno', nombre: 'Mateo de prueba', pin: '' }).ok).toBe(true);
    expect(auth.loginAlumno('⭐🐱🌈⚽')).toBe(true);
    expect(auth.nombreUsuario()).toBe('Mateo de prueba');
  });

  it('desactiva y reactiva el acceso', () => {
    expect(usuarios.cambiarEstado('alumno-001', false).ok).toBe(true);
    expect(auth.loginAlumno('⭐🐱🌈⚽')).toBe(false);
    expect(usuarios.cambiarEstado('alumno-001', true).ok).toBe(true);
    expect(auth.loginAlumno('⭐🐱🌈⚽')).toBe(true);
  });

  it('no restaura una sesión de una cuenta desactivada', () => {
    auth.loginAlumno('⭐🐱🌈⚽');
    usuarios.cambiarEstado('alumno-001', false);
    expect(new AuthService(new UsuariosService()).autenticado()).toBe(false);
  });

  it('persiste cuentas y cambios de credenciales al recrear el servicio', () => {
    usuarios.crear(nuevoPadre);
    const id = usuarios.listado().find(u => u.correo === nuevoPadre.correo)!.id;
    usuarios.editar(id, { ...nuevoPadre, clave: 'otra2026' });
    const restaurado = new AuthService(new UsuariosService());
    expect(restaurado.loginAdulto(nuevoPadre.correo, nuevoPadre.clave, 'padre')).toBe(false);
    expect(restaurado.loginAdulto(nuevoPadre.correo, 'otra2026', 'padre')).toBe(true);
    expect(restaurado.idUsuario()).toBe(id);
  });

  it('protege los docentes de la edición y mantiene el rol de las cuentas', () => {
    expect(usuarios.cambiarEstado('maestro-001', false).ok).toBe(false);
    expect(usuarios.editar('maestro-001', nuevoPadre).ok).toBe(false);
    expect(usuarios.editar('alumno-001', nuevoPadre).ok).toBe(false);
  });

  it('no sobrescribe un catálogo local inválido', () => {
    localStorage.setItem(CLAVE_USUARIOS, '{');
    const restaurado = new UsuariosService();
    expect(restaurado.aviso()).toBeTruthy();
    expect(restaurado.crear(nuevoAlumno).ok).toBe(false);
    expect(localStorage.getItem(CLAVE_USUARIOS)).toBe('{');
  });
});
