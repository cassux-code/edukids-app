import { Injectable } from '@angular/core';
import { USUARIOS_MOCK } from '../data/usuarios.mock';

interface EstadoIntentos {
  fallos: number;
  bloqueadoHasta: number;
}

@Injectable({ providedIn: 'root' })
export class IntentosService {
  private readonly prefijo = 'edukids_intentos_';
  private readonly memoria = new Map<string, EstadoIntentos>();
  private readonly maxIntentos = 5;
  private readonly duracion = 60_000;

  claveAdulto(correo: string): string {
    const normalizado = correo.trim().toLowerCase();
    const usuario = USUARIOS_MOCK.find(u =>
      u.rol !== 'alumno' && u.correo === normalizado
    );
    return usuario?.id ?? 'adulto-desconocido';
  }

  claveAlumno(id?: string | null): string {
    return id ?? 'alumno-dispositivo';
  }

  segundos(clave: string): number {
    return Math.max(0, Math.ceil(
      (this.leer(clave).bloqueadoHasta - Date.now()) / 1000
    ));
  }

  registrarFallo(clave: string): void {
    if (this.segundos(clave) > 0) return;
    const anterior = this.leer(clave);
    const fallos = anterior.bloqueadoHasta > 0 ? 1 : anterior.fallos + 1;
    this.guardar(clave, {
      fallos,
      bloqueadoHasta: fallos >= this.maxIntentos
        ? Date.now() + this.duracion : 0
    });
  }

  limpiar(clave: string): void {
    this.guardar(clave, { fallos: 0, bloqueadoHasta: 0 });
    try { sessionStorage.removeItem(this.prefijo + clave); } catch {}
  }

  private leer(clave: string): EstadoIntentos {
    const existente = this.memoria.get(clave);
    if (existente) return existente;
    try {
      const raw = sessionStorage.getItem(this.prefijo + clave);
      if (raw) {
        const dato = JSON.parse(raw) as EstadoIntentos;
        if (dato && Number.isInteger(dato.fallos) && dato.fallos >= 0
          && dato.fallos <= this.maxIntentos
          && Number.isFinite(dato.bloqueadoHasta) && dato.bloqueadoHasta >= 0) {
          this.memoria.set(clave, dato);
          return dato;
        }
      }
    } catch {}
    return { fallos: 0, bloqueadoHasta: 0 };
  }

  private guardar(clave: string, estado: EstadoIntentos): void {
    this.memoria.set(clave, estado);
    try {
      sessionStorage.setItem(this.prefijo + clave, JSON.stringify(estado));
    } catch {}
  }
}
