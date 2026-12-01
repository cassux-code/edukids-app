import { Injectable, computed, signal } from '@angular/core';
import { USUARIOS_MOCK } from '../data/usuarios.mock';
import type { RolAdulto, RolUsuario, Usuario, UsuarioAutenticado } from '../models/usuario.model';

export const CLAVE_USUARIOS = 'edukids_usuarios_v1';
export const EMOJIS_PIN = [
  { emoji: '⭐', nombre: 'Estrella' },
  { emoji: '🐱', nombre: 'Gato' },
  { emoji: '🌈', nombre: 'Arcoíris' },
  { emoji: '⚽', nombre: 'Pelota' },
  { emoji: '🐸', nombre: 'Rana' },
  { emoji: '🚀', nombre: 'Cohete' },
] as const;

type Cuenta = Usuario & { readonly activo: boolean };
export type RolGestionable = 'padre' | 'alumno';

export interface UsuarioListado extends UsuarioAutenticado {
  readonly correo?: string;
  readonly activo: boolean;
}

export interface DatosUsuario {
  rol: RolGestionable;
  nombre: string;
  correo?: string;
  clave?: string;
  pin?: string;
}

export interface ResultadoGestion {
  ok: boolean;
  mensaje: string;
}

function pinValido(pin: string): boolean {
  const imagenes = Array.from(pin);
  return imagenes.length === 4 && imagenes.every(
    imagen => EMOJIS_PIN.some(opcion => opcion.emoji === imagen)
  );
}

function correoValido(correo: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
}

function esCuenta(dato: unknown): dato is Cuenta {
  if (typeof dato !== 'object' || dato === null) return false;
  const u = dato as Partial<Cuenta>;
  if (typeof u.id !== 'string' || !u.id ||
      typeof u.nombre !== 'string' || !u.nombre.trim() ||
      typeof u.activo !== 'boolean') return false;
  if (u.rol === 'alumno') {
    return typeof u.pin === 'string' && pinValido(u.pin);
  }
  if (u.rol !== 'padre' && u.rol !== 'maestro') return false;
  return typeof u.correo === 'string' && correoValido(u.correo) &&
    typeof u.clave === 'string' && u.clave.length >= 6;
}

function sinDuplicados(cuentas: readonly Cuenta[]): boolean {
  const ids = new Set<string>();
  const correos = new Set<string>();
  const pines = new Set<string>();
  for (const u of cuentas) {
    if (ids.has(u.id)) return false;
    ids.add(u.id);
    if (u.rol === 'alumno') {
      if (pines.has(u.pin)) return false;
      pines.add(u.pin);
    } else {
      const correo = u.correo.trim().toLowerCase();
      if (correos.has(correo)) return false;
      correos.add(correo);
    }
  }
  return true;
}

@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly cuentas = signal<readonly Cuenta[]>(
    USUARIOS_MOCK.map(u => ({ ...u, activo: true }))
  );
  private readonly _aviso = signal('');
  readonly aviso = this._aviso.asReadonly();

  // El panel no recibe contraseñas ni PIN almacenados.
  readonly listado = computed<readonly UsuarioListado[]>(() =>
    this.cuentas().map(u => ({
      id: u.id, nombre: u.nombre, rol: u.rol, activo: u.activo,
      ...(u.rol !== 'alumno' ? { correo: u.correo } : {}),
    }))
  );

  constructor() {
    this.cargar();
  }

  private cargar(): void {
    try {
      const raw = localStorage.getItem(CLAVE_USUARIOS);
      if (raw === null) return;
      const datos: unknown = JSON.parse(raw);
      if (!Array.isArray(datos) || !datos.every(esCuenta) ||
          !sinDuplicados(datos) || !datos.some(u => u.rol === 'maestro' && u.activo)) {
        throw new Error('Catálogo inválido');
      }
      this.cuentas.set(datos);
    } catch {
      // No sobrescribir datos dañados con los datos iniciales.
      this._aviso.set('No se pudo leer el catálogo local. Se muestran las cuentas de demostración en modo de solo lectura.');
    }
  }

  private identidad(u: Cuenta | undefined): UsuarioAutenticado | null {
    return u ? { id: u.id, nombre: u.nombre, rol: u.rol } : null;
  }

  autenticarAdulto(correo: string, clave: string, rol?: RolAdulto): UsuarioAutenticado | null {
    const normalizado = correo.trim().toLowerCase();
    return this.identidad(this.cuentas().find(u => u.activo && u.rol !== 'alumno' &&
      u.correo.trim().toLowerCase() === normalizado && u.clave === clave &&
      (rol === undefined || u.rol === rol)));
  }

  autenticarAlumno(pin: string): UsuarioAutenticado | null {
    return this.identidad(this.cuentas().find(u => u.activo && u.rol === 'alumno' && u.pin === pin));
  }

  identidadActiva(id: string): UsuarioAutenticado | null {
    return this.identidad(this.cuentas().find(u => u.id === id && u.activo));
  }

  crear(datos: DatosUsuario): ResultadoGestion {
    return this.guardarDatos(datos);
  }

  editar(id: string, datos: DatosUsuario): ResultadoGestion {
    const actual = this.cuentas().find(u => u.id === id);
    if (!actual || actual.rol === 'maestro' || actual.rol !== datos.rol) {
      return this.error('No se puede modificar esta cuenta ni cambiar su rol.');
    }
    return this.guardarDatos(datos, actual);
  }

  cambiarEstado(id: string, activo: boolean): ResultadoGestion {
    const actual = this.cuentas().find(u => u.id === id);
    if (!actual || actual.rol === 'maestro') {
      return this.error('Esta cuenta no se puede modificar desde el panel.');
    }
    return this.persistir(this.cuentas().map(u => u.id === id ? { ...u, activo } : u),
      activo ? 'Cuenta activada.' : 'Cuenta desactivada.');
  }

  private guardarDatos(datos: DatosUsuario, actual?: Cuenta): ResultadoGestion {
    if (this.aviso()) return this.error(this.aviso());
    const nombre = datos.nombre.trim();
    if (!nombre || nombre.length > 100) return this.error('Ingresa un nombre de hasta 100 caracteres.');
    if (datos.rol !== 'padre' && datos.rol !== 'alumno') {
      return this.error('Solo puedes gestionar cuentas de padres y alumnos.');
    }
    const id = actual?.id ?? this.nuevoId(datos.rol);
    const activo = actual?.activo ?? true;
    let cuenta: Cuenta;
    if (datos.rol === 'alumno') {
      const pin = datos.pin || (actual?.rol === 'alumno' ? actual.pin : '');
      if (!pinValido(pin)) return this.error('Selecciona exactamente cuatro de los seis emojis.');
      if (this.cuentas().some(u => u.id !== id && u.rol === 'alumno' && u.pin === pin)) {
        return this.error('Este PIN ya pertenece a otro alumno. Elige otra secuencia.');
      }
      cuenta = { ...(actual?.rol === 'alumno' ? actual : {}), id, nombre, rol: 'alumno', pin, activo };
    } else {
      const correo = (datos.correo ?? '').trim().toLowerCase();
      const clave = datos.clave || (actual?.rol === 'padre' ? actual.clave : '');
      if (!correoValido(correo) || correo.length > 254) return this.error('Ingresa un correo válido.');
      if (clave.length < 6 || clave.length > 128 || !clave.trim()) {
        return this.error('La contraseña debe tener entre 6 y 128 caracteres.');
      }
      if (this.cuentas().some(u => u.id !== id && u.rol !== 'alumno' && u.correo.trim().toLowerCase() === correo)) {
        return this.error('Este correo ya está registrado.');
      }
      cuenta = { id, nombre, rol: 'padre', correo, clave, activo };
    }
    const siguientes = actual
      ? this.cuentas().map(u => u.id === id ? cuenta : u)
      : [...this.cuentas(), cuenta];
    return this.persistir(siguientes, actual ? 'Cambios guardados.' : 'Usuario registrado correctamente.');
  }

  private nuevoId(rol: RolUsuario): string {
    // Identificador local, no un secreto ni una credencial.
    let id: string;
    do {
      id = `${rol}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    } while (this.cuentas().some(u => u.id === id));
    return id;
  }

  private persistir(cuentas: readonly Cuenta[], mensaje: string): ResultadoGestion {
    if (this.aviso()) return this.error(this.aviso());
    try {
      localStorage.setItem(CLAVE_USUARIOS, JSON.stringify(cuentas));
      this.cuentas.set(cuentas);
      return { ok: true, mensaje };
    } catch {
      return this.error('No se pudieron guardar los cambios en este navegador.');
    }
  }

  private error(mensaje: string): ResultadoGestion {
    return { ok: false, mensaje };
  }
}
