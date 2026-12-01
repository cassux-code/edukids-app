import { Injectable, inject, signal, DestroyRef } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class SesionService {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly _segundosAviso = signal<number | null>(null);
  readonly segundosAviso = this._segundosAviso.asReadonly();

  constructor() {
    if (typeof window === 'undefined') return;
    const comprobar = () => this.comprobarSesion();
    const registrar = (evento: Event) => {
      if (evento.target instanceof Element &&
          evento.target.closest('[data-control-sesion]')) return;
      this.continuarSesion();
    };
    const eventos = ['pointerdown', 'keydown', 'wheel', 'input'];
    eventos.forEach(tipo => window.addEventListener(tipo, registrar, true));
    window.addEventListener('focus', comprobar);
    document.addEventListener('visibilitychange', comprobar);
    const timer = window.setInterval(comprobar, 1000);
    this.destroyRef.onDestroy(() => {
      eventos.forEach(tipo => window.removeEventListener(tipo, registrar, true));
      window.removeEventListener('focus', comprobar);
      document.removeEventListener('visibilitychange', comprobar);
      window.clearInterval(timer);
    });
    comprobar();
  }

  comprobarSesion(): void {
    if (!this.auth.autenticado()) {
      this._segundosAviso.set(null);
      return;
    }
    const restante = this.auth.tiempoRestanteSesion();
    if (restante <= 0) {
      this.cerrarSesion();
    } else {
      this._segundosAviso.set(restante <= 60_000 ? Math.ceil(restante / 1000) : null);
    }
  }

  continuarSesion(): void {
    if (!this.auth.autenticado()) return;
    if (this.auth.tiempoRestanteSesion() <= 0) {
      this.cerrarSesion();
      return;
    }
    this.auth.registrarActividad();
    this._segundosAviso.set(null);
  }

  cerrarSesion(): void {
    this.auth.logout();
    this._segundosAviso.set(null);
    void this.router.navigate(['/login'], { replaceUrl: true });
  }
}
