import { Injectable, signal } from '@angular/core';

/* =====================================================================
 *  MÓDULO ARTE Y SONIDOS - Servicio compartido (docente <-> estudiante)
 *  - El docente guarda aquí la configuración del módulo.
 *  - El estudiante la lee para saber qué herramientas, retos y sonidos ve.
 *  - También guarda la galería de dibujos y las estadísticas de uso.
 *  Todo se persiste en localStorage (igual que MatematicasConfigService).
 * ===================================================================== */

// ---------- Modelos ----------
export interface NotaArte {
  nombre: string;
  freq: number;
  color: string;
}

export interface EfectoArte {
  id: string;
  icono: string;
  nombre: string;
  archivo: string; // ruta opcional en public/sounds/ (si no existe se sintetiza)
}

export interface RetoDibujo {
  id: string;
  titulo: string;
  emoji: string;
  descripcion: string;
  activo: boolean;
}

export interface MelodiaArte {
  id: string;
  nombre: string;
  emoji: string;
  notas: number[]; // índices dentro de NOTAS_ARTE
  activa: boolean;
}

export interface PestanasArte {
  lienzo: boolean;
  xilofono: boolean;
  sonidos: boolean;
  galeria: boolean;
}

export interface ArteConfig {
  pestanas: PestanasArte;
  colores: string[];
  grosorMax: number;
  permitirBorrador: boolean;
  efectosActivos: string[]; // ids de EFECTOS_ARTE habilitados
  retos: RetoDibujo[];
  melodias: MelodiaArte[];
}

export interface DibujoGuardado {
  id: string;
  fecha: string; // ISO
  reto: string;  // título del reto, o 'Dibujo libre'
  imagen: string; // data URL (miniatura)
}

export interface ArteEstadisticas {
  trazos: number;
  dibujosGuardados: number;
  notasTocadas: number;
  melodiasIntentadas: number;
  melodiasCompletadas: number;
  sonidosReproducidos: number;
  ultimaActividad: string;
}

// ---------- Catálogos fijos ----------
export const NOTAS_ARTE: NotaArte[] = [
  { nombre: 'Do', freq: 261.63, color: '#ef4444' },
  { nombre: 'Re', freq: 293.66, color: '#f97316' },
  { nombre: 'Mi', freq: 329.63, color: '#eab308' },
  { nombre: 'Fa', freq: 349.23, color: '#22c55e' },
  { nombre: 'Sol', freq: 392.0, color: '#06b6d4' },
  { nombre: 'La', freq: 440.0, color: '#3b82f6' },
  { nombre: 'Si', freq: 493.88, color: '#8b5cf6' },
  { nombre: 'Do', freq: 523.25, color: '#ec4899' }
];

// Si existe el .mp3 en public/sounds/ se usa; si no, se genera un sonido sintético.
export const EFECTOS_ARTE: EfectoArte[] = [
  { id: 'lluvia', icono: '🌧️', nombre: 'Lluvia', archivo: 'sounds/lluvia.mp3' },
  { id: 'viento', icono: '🌬️', nombre: 'Viento', archivo: 'sounds/viento.mp3' },
  { id: 'pajaro', icono: '🐦', nombre: 'Pájaro', archivo: 'sounds/pajaro.mp3' },
  { id: 'perro', icono: '🐶', nombre: 'Perro', archivo: 'sounds/perro.mp3' },
  { id: 'gato', icono: '🐱', nombre: 'Gato', archivo: 'sounds/gato.mp3' },
  { id: 'vaca', icono: '🐮', nombre: 'Vaca', archivo: 'sounds/vaca.mp3' },
  { id: 'rana', icono: '🐸', nombre: 'Rana', archivo: 'sounds/rana.mp3' }
];

const CLAVE_CONFIG = 'edukids_arte_config_v1';
const CLAVE_GALERIA = 'edukids_arte_galeria_v1';
const CLAVE_STATS = 'edukids_arte_stats_v1';
const MAX_DIBUJOS = 8; // la galería guarda los 8 más recientes (límite de localStorage)

const CONFIG_POR_DEFECTO: ArteConfig = {
  pestanas: { lienzo: true, xilofono: true, sonidos: true, galeria: true },
  colores: ['#0f172a', '#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#92400e'],
  grosorMax: 30,
  permitirBorrador: true,
  efectosActivos: EFECTOS_ARTE.map(e => e.id),
  retos: [
    { id: 'reto-casa', titulo: 'Mi casa', emoji: '🏠', descripcion: 'Dibuja tu casa con puerta, ventanas y techo.', activo: true },
    { id: 'reto-animal', titulo: 'Mi animal favorito', emoji: '🐾', descripcion: 'Dibuja el animal que más te gusta.', activo: true },
    { id: 'reto-sol', titulo: 'Un día soleado', emoji: '☀️', descripcion: 'Dibuja el sol, las nubes y un árbol.', activo: true },
    { id: 'reto-familia', titulo: 'Mi familia', emoji: '👨‍👩‍👧', descripcion: 'Dibuja a las personas que quieres.', activo: true },
    { id: 'reto-arcoiris', titulo: 'Un arcoíris', emoji: '🌈', descripcion: 'Dibuja un arcoíris con todos sus colores.', activo: true }
  ],
  melodias: [
    { id: 'mel-escalera', nombre: 'Escalera musical', emoji: '🪜', notas: [0, 1, 2, 3, 4, 5, 6, 7], activa: true },
    { id: 'mel-estrellita', nombre: 'Estrellita', emoji: '⭐', notas: [0, 0, 4, 4, 5, 5, 4], activa: true },
    { id: 'mel-corderito', nombre: 'Corderito', emoji: '🐑', notas: [2, 1, 0, 1, 2, 2, 2], activa: true }
  ]
};

const STATS_POR_DEFECTO: ArteEstadisticas = {
  trazos: 0,
  dibujosGuardados: 0,
  notasTocadas: 0,
  melodiasIntentadas: 0,
  melodiasCompletadas: 0,
  sonidosReproducidos: 0,
  ultimaActividad: 'Sin registros aún'
};

@Injectable({ providedIn: 'root' })
export class ArteConfigService {
  private _config = signal<ArteConfig>(this.cargarConfig());
  private _galeria = signal<DibujoGuardado[]>(this.leer<DibujoGuardado[]>(CLAVE_GALERIA, []));
  private _stats = signal<ArteEstadisticas>({ ...STATS_POR_DEFECTO, ...this.leer<Partial<ArteEstadisticas>>(CLAVE_STATS, {}) });

  public readonly config = this._config.asReadonly();
  public readonly galeria = this._galeria.asReadonly();
  public readonly estadisticas = this._stats.asReadonly();

  // ===== Configuración (la edita el docente) =====
  guardarConfig(config: ArteConfig): void {
    const limpia = structuredClone(config);
    this._config.set(limpia);
    this.escribir(CLAVE_CONFIG, limpia);
  }

  restaurarConfig(): ArteConfig {
    const fresca = structuredClone(CONFIG_POR_DEFECTO);
    this.guardarConfig(fresca);
    return fresca;
  }

  /** Copia editable para que el docente trabaje sin afectar al estudiante hasta guardar. */
  copiaConfig(): ArteConfig {
    return structuredClone(this._config());
  }

  // ===== Galería de dibujos (la usa el estudiante) =====
  agregarDibujo(reto: string, imagen: string): boolean {
    const nuevo: DibujoGuardado = {
      id: 'd-' + Date.now(),
      fecha: new Date().toISOString(),
      reto,
      imagen
    };
    const lista = [nuevo, ...this._galeria()].slice(0, MAX_DIBUJOS);
    const ok = this.escribir(CLAVE_GALERIA, lista);
    if (ok) this._galeria.set(lista);
    return ok;
  }

  eliminarDibujo(id: string): void {
    const lista = this._galeria().filter(d => d.id !== id);
    this._galeria.set(lista);
    this.escribir(CLAVE_GALERIA, lista);
  }

  vaciarGaleria(): void {
    this._galeria.set([]);
    this.escribir(CLAVE_GALERIA, []);
  }

  // ===== Estadísticas (las alimenta el estudiante, las ve el docente) =====
  sumar(campo: Exclude<keyof ArteEstadisticas, 'ultimaActividad'>, cantidad = 1): void {
    const s = { ...this._stats() };
    s[campo] += cantidad;
    s.ultimaActividad = new Date().toLocaleString('es-EC');
    this._stats.set(s);
    this.escribir(CLAVE_STATS, s);
  }

  reiniciarEstadisticas(): void {
    this._stats.set({ ...STATS_POR_DEFECTO });
    this.escribir(CLAVE_STATS, STATS_POR_DEFECTO);
  }

  // ===== Utilidades internas =====
  private cargarConfig(): ArteConfig {
    const base = structuredClone(CONFIG_POR_DEFECTO);
    const guardada = this.leer<Partial<ArteConfig>>(CLAVE_CONFIG, {});
    return {
      ...base,
      ...guardada,
      pestanas: { ...base.pestanas, ...(guardada.pestanas ?? {}) },
      colores: Array.isArray(guardada.colores) && guardada.colores.length > 0 ? guardada.colores : base.colores,
      efectosActivos: Array.isArray(guardada.efectosActivos) ? guardada.efectosActivos : base.efectosActivos,
      retos: Array.isArray(guardada.retos) ? guardada.retos : base.retos,
      melodias: Array.isArray(guardada.melodias) ? guardada.melodias : base.melodias
    };
  }

  private leer<T>(clave: string, porDefecto: T): T {
    try {
      const raw = localStorage.getItem(clave);
      if (raw) return JSON.parse(raw) as T;
    } catch {}
    return porDefecto;
  }

  private escribir(clave: string, valor: unknown): boolean {
    try {
      localStorage.setItem(clave, JSON.stringify(valor));
      return true;
    } catch {
      return false; // cuota llena o almacenamiento bloqueado
    }
  }
}
