import { Injectable, computed, signal } from '@angular/core';
import { UsuariosService } from './usuarios.service';
import type {
  RolAdulto,
  RolUsuario,
  SesionGuardada,
  UsuarioAutenticado,
} from '../models/usuario.model';

// Mantiene la compatibilidad con importaciones del servicio original.
export type { RolUsuario } from '../models/usuario.model';

const CLAVE_SESION = 'edukids_sesion';
const LIMITE_INACTIVIDAD: Record<RolUsuario, number> = {
  padre: 30 * 60_000,
  maestro: 30 * 60_000,
  alumno: 15 * 60_000
};

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  // Una sola fuente de verdad para evitar estados inconsistentes.
  private readonly _usuario = signal<UsuarioAutenticado | null>(null);

  public readonly usuarioActual = this._usuario.asReadonly();
  public readonly autenticado = computed(() => this._usuario() !== null);
  public readonly nombreUsuario = computed(() => this._usuario()?.nombre ?? '');
  public readonly rolUsuario = computed(() => this._usuario()?.rol ?? null);
  public readonly idUsuario = computed(() => this._usuario()?.id ?? null);

  private ultimaActividad = 0;

  constructor(private readonly usuarios: UsuariosService = new UsuariosService()) {
    this.restaurarSesion();
  }

  // El rol esperado es opcional: el formulario actual no lo necesita.
  loginAdulto(correo: string, clave: string, rolEsperado?: RolAdulto): boolean {
    const usuario = this.usuarios.autenticarAdulto(correo, clave, rolEsperado);
    if (!usuario) return false;
    this.iniciarSesion(usuario);
    return true;
  }

  // Acceso directo por PIN: se conserva la modalidad de seis emojis.
  loginAlumno(pin: string): boolean {
    const usuario = this.usuarios.autenticarAlumno(pin);
    if (!usuario) return false;
    this.iniciarSesion(usuario);
    return true;
  }

  private iniciarSesion(usuario: UsuarioAutenticado): void {
    this._usuario.set(usuario);
    this.registrarActividad();
  }

  registrarActividad(): void {
    const usuarioId = this.idUsuario();
    if (!usuarioId) return;

    this.ultimaActividad = Date.now();
    const sesion: SesionGuardada = {
      version: 1,
      usuarioId,
      ultimaActividad: this.ultimaActividad
    };

    try {
      sessionStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
    } catch {
      // La sesion sigue disponible en memoria.
    }
  }

  tiempoRestanteSesion(ahora = Date.now()): number {
    const rol = this.rolUsuario();
    if (!rol) return 0;
    const limite = LIMITE_INACTIVIDAD[rol];
    return Math.max(0, limite - Math.max(0, ahora - this.ultimaActividad));
  }

  private restaurarSesion(): void {
    try {
      const raw = sessionStorage.getItem(CLAVE_SESION);
      if (raw === null) return;

      const datos: unknown = JSON.parse(raw);
      if (!this.esSesionValida(datos)) {
        this.logout();
        return;
      }

      // Se recupera el nombre y rol desde el catalogo, no desde el almacenamiento.
      const usuario = this.usuarios.identidadActiva(datos.usuarioId);
      if (!usuario) {
        this.logout();
        return;
      }

      const ahora = Date.now();
      const ultima = datos.ultimaActividad ?? ahora;
      if (ultima > ahora || ahora - ultima >= LIMITE_INACTIVIDAD[usuario.rol]) {
        this.logout();
        return;
      }
      this.ultimaActividad = ultima;
      this._usuario.set(usuario);
      if (datos.ultimaActividad === undefined) this.registrarActividad();
    } catch {
      this.logout();
    }
  }

  private esSesionValida(datos: unknown): datos is SesionGuardada {
    return typeof datos === 'object'
      && datos !== null
      && 'version' in datos
      && datos.version === 1
      && 'usuarioId' in datos
      && typeof datos.usuarioId === 'string'
      && datos.usuarioId.length > 0
      && (!('ultimaActividad' in datos)
        || (typeof datos.ultimaActividad === 'number'
          && Number.isFinite(datos.ultimaActividad)
          && datos.ultimaActividad > 0));
  }

  logout(): void {
    this._usuario.set(null);
    this.ultimaActividad = 0;

    try {
      sessionStorage.removeItem(CLAVE_SESION);
    } catch {
      // La sesion en memoria ya se ha cerrado.
    }
  }

  isLoggedIn(): boolean {
    return this.autenticado();
  }

  tieneRol(rol: RolUsuario): boolean {
    return this.rolUsuario() === rol;
  }
}
