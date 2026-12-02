import { Component, ElementRef, HostListener, OnDestroy, computed, inject, signal, ViewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ProgresoService } from '../../services/progreso.service';
import {
  ArteConfigService,
  EFECTOS_ARTE,
  EfectoArte,
  MelodiaArte,
  NOTAS_ARTE,
  RetoDibujo
} from '../../services/arte-config.service';

type Pestana = 'lienzo' | 'xilofono' | 'sonidos' | 'galeria';

@Component({
  selector: 'app-arte-sonido',
  standalone: true,
  imports: [RouterLink, DatePipe],
  templateUrl: './arte-sonido.component.html',
  styleUrls: ['./arte-sonido.component.css']
})
export class ArteSonidoComponent implements OnDestroy {
  private auth = inject(AuthService);
  private progreso = inject(ProgresoService);
  private arte = inject(ArteConfigService);

  // ---------- Configuración definida por el docente ----------
  config = this.arte.config;
  galeria = this.arte.galeria;

  // ---------- Menú de pestañas ----------
  private _pestana = signal<Pestana | null>(null);

  pestanasVisibles = computed(() => {
    const p = this.config().pestanas;
    const todas: { id: Pestana; icono: string; texto: string }[] = [
      { id: 'lienzo', icono: '🖌️', texto: 'Dibujar' },
      { id: 'xilofono', icono: '🎹', texto: 'Xilófono' },
      { id: 'sonidos', icono: '🔊', texto: 'Sonidos' },
      { id: 'galeria', icono: '🖼️', texto: 'Mis dibujos' }
    ];
    return todas.filter(t => p[t.id]);
  });

  // Pestaña activa: la elegida o, si no hay, la primera habilitada por el docente
  pestana = computed<Pestana | null>(() => {
    const visibles = this.pestanasVisibles();
    const elegida = this._pestana();
    if (elegida && visibles.some(v => v.id === elegida)) return elegida;
    return visibles.length > 0 ? visibles[0].id : null;
  });

  cambiarPestana(p: Pestana) {
    this._pestana.set(p);
  }

  // ---------- Lienzo ----------
  color = signal('#0284c7');
  grosor = signal(6);
  borrador = signal(false);
  mensajeLienzo = signal('');
  puedeDeshacer = signal(false);

  retosActivos = computed(() => this.config().retos.filter(r => r.activo));
  private _retoId = signal<string | null>(null);
  retoActual = computed<RetoDibujo | null>(() => {
    const activos = this.retosActivos();
    return activos.find(r => r.id === this._retoId()) ?? null;
  });

  private canvas?: HTMLCanvasElement;
  private ctx?: CanvasRenderingContext2D;
  private dibujando = false;
  private trazoEnCurso = false;
  private historial: ImageData[] = [];

  // El canvas está dentro de un @if (depende de la config del docente), por eso se
  // inicializa cuando Angular lo crea en lugar de usar ngAfterViewInit.
  @ViewChild('lienzo') set lienzoRef(el: ElementRef<HTMLCanvasElement> | undefined) {
    if (!el) return;
    this.canvas = el.nativeElement;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true }) ?? undefined;
    this.limpiarFondo();
  }

  // ---------- Xilófono ----------
  notas = NOTAS_ARTE;
  notaActiva = signal(-1);
  melodiasActivas = computed(() => this.config().melodias.filter(m => m.activa && m.notas.length > 0));
  melodiaActual = signal<MelodiaArte | null>(null);
  pasoMelodia = signal(0);
  mensajeMelodia = signal('');
  errorTecla = signal(-1);

  // ---------- Efectos de sonido ----------
  efectosVisibles = computed<EfectoArte[]>(() =>
    EFECTOS_ARTE.filter(e => this.config().efectosActivos.includes(e.id))
  );
  efectoSonando = signal('');

  // ---------- Reporte de progreso (se envía a Logros y Reportes) ----------
  private inicioSesion = Date.now();
  private sesion = { trazos: 0, guardados: 0, notas: 0, melodiasOk: 0, melodiasIntentos: 0, sonidos: 0 };

  private audioCtx?: AudioContext;

  // =====================================================================
  //  LIENZO
  // =====================================================================
  private posicion(e: PointerEvent) {
    const canvas = this.canvas!;
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height)
    };
  }

  empezar(e: PointerEvent) {
    if (!this.ctx || !this.canvas) return;
    this.guardarHistorial();
    this.dibujando = true;
    this.trazoEnCurso = true;
    this.canvas.setPointerCapture(e.pointerId);
    const { x, y } = this.posicion(e);
    this.ctx.beginPath();
    this.ctx.moveTo(x, y);
    this.trazar(x, y); // punto al hacer un solo clic
  }

  mover(e: PointerEvent) {
    if (!this.dibujando) return;
    const { x, y } = this.posicion(e);
    this.trazar(x, y);
  }

  terminar() {
    if (this.dibujando && this.trazoEnCurso) {
      // Un trazo completo = un movimiento de pointerdown a pointerup
      this.sesion.trazos++;
      this.arte.sumar('trazos');
    }
    this.dibujando = false;
    this.trazoEnCurso = false;
    this.ctx?.beginPath();
  }

  private trazar(x: number, y: number) {
    const ctx = this.ctx!;
    ctx.lineWidth = this.grosor();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = this.borrador() ? '#ffffff' : this.color();
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
  }

  elegirColor(c: string) {
    this.color.set(c);
    this.borrador.set(false);
  }

  cambiarColor(e: Event) {
    this.elegirColor((e.target as HTMLInputElement).value);
  }

  cambiarGrosor(e: Event) {
    this.grosor.set(+(e.target as HTMLInputElement).value);
  }

  alternarBorrador() {
    this.borrador.set(!this.borrador());
  }

  private guardarHistorial() {
    if (!this.ctx || !this.canvas) return;
    this.historial.push(this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height));
    if (this.historial.length > 15) this.historial.shift(); // limita memoria
    this.puedeDeshacer.set(true);
  }

  deshacer() {
    const previo = this.historial.pop();
    if (previo && this.ctx) this.ctx.putImageData(previo, 0, 0);
    this.puedeDeshacer.set(this.historial.length > 0);
  }

  private limpiarFondo() {
    if (!this.ctx || !this.canvas) return;
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  limpiar() {
    this.guardarHistorial();
    this.limpiarFondo();
  }

  nuevoReto() {
    const activos = this.retosActivos();
    if (activos.length === 0) return;
    const otros = activos.filter(r => r.id !== this._retoId());
    const lista = otros.length > 0 ? otros : activos;
    this._retoId.set(lista[Math.floor(Math.random() * lista.length)].id);
  }

  quitarReto() {
    this._retoId.set(null);
  }

  descargar() {
    if (!this.canvas) return;
    const a = document.createElement('a');
    a.href = this.canvas.toDataURL('image/png');
    a.download = 'mi-dibujo-edukids.png';
    a.click();
  }

  /** Guarda una miniatura del dibujo en la galería del alumno (localStorage). */
  guardarEnGaleria() {
    if (!this.canvas) return;
    const mini = document.createElement('canvas');
    mini.width = 450;
    mini.height = 250;
    const mctx = mini.getContext('2d')!;
    mctx.drawImage(this.canvas, 0, 0, mini.width, mini.height);
    const titulo = this.retoActual()?.titulo ?? 'Dibujo libre';
    const ok = this.arte.agregarDibujo(titulo, mini.toDataURL('image/jpeg', 0.75));
    if (ok) {
      this.sesion.guardados++;
      this.arte.sumar('dibujosGuardados');
      this.mostrarMensaje(this.mensajeLienzo, '¡Dibujo guardado en Mis dibujos! 🎉');
    } else {
      this.mostrarMensaje(this.mensajeLienzo, 'No se pudo guardar. Intenta borrar algún dibujo antiguo.');
    }
  }

  eliminarDibujo(id: string) {
    this.arte.eliminarDibujo(id);
  }

  descargarDibujo(imagen: string) {
    const a = document.createElement('a');
    a.href = imagen;
    a.download = 'mi-dibujo-edukids.jpg';
    a.click();
  }

  // =====================================================================
  //  XILÓFONO
  // =====================================================================
  private ac(): AudioContext {
    if (!this.audioCtx) this.audioCtx = new AudioContext();
    if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
    return this.audioCtx;
  }

  private sonarNota(i: number) {
    const ac = this.ac();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.value = this.notas[i].freq;
    gain.gain.setValueAtTime(0.0001, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.6, ac.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 1.0);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + 1.0);

    this.notaActiva.set(i);
    setTimeout(() => this.notaActiva.set(-1), 180);
  }

  tocarNota(i: number) {
    this.sonarNota(i);
    this.sesion.notas++;
    this.arte.sumar('notasTocadas');

    const mel = this.melodiaActual();
    if (!mel) return; // modo libre

    const paso = this.pasoMelodia();
    if (mel.notas[paso] === i) {
      const siguiente = paso + 1;
      if (siguiente >= mel.notas.length) {
        this.sesion.melodiasOk++;
        this.sesion.melodiasIntentos++;
        this.arte.sumar('melodiasCompletadas');
        this.arte.sumar('melodiasIntentadas');
        this.melodiaActual.set(null);
        this.pasoMelodia.set(0);
        this.mostrarMensaje(this.mensajeMelodia, `¡Bravo! Completaste "${mel.nombre}" 🌟`);
      } else {
        this.pasoMelodia.set(siguiente);
      }
    } else {
      // Nota equivocada: se reinicia la melodía (cuenta como un intento fallido)
      this.sesion.melodiasIntentos++;
      this.arte.sumar('melodiasIntentadas');
      this.pasoMelodia.set(0);
      this.errorTecla.set(i);
      setTimeout(() => this.errorTecla.set(-1), 350);
      this.mostrarMensaje(this.mensajeMelodia, '¡Casi! Vuelve a empezar, tú puedes 💪');
    }
  }

  elegirMelodia(m: MelodiaArte | null) {
    this.melodiaActual.set(m);
    this.pasoMelodia.set(0);
    this.mensajeMelodia.set('');
  }

  /** Indica qué tecla debe tocar ahora el alumno (para resaltarla). */
  teclaSugerida(i: number): boolean {
    const mel = this.melodiaActual();
    return !!mel && mel.notas[this.pasoMelodia()] === i;
  }

  nombreNota(i: number): string {
    return this.notas[i]?.nombre ?? '';
  }

  // =====================================================================
  //  EFECTOS DE SONIDO
  // =====================================================================
  reproducirEfecto(ef: EfectoArte) {
    this.sesion.sonidos++;
    this.arte.sumar('sonidosReproducidos');
    this.efectoSonando.set(ef.id);
    setTimeout(() => this.efectoSonando.set(''), 600);

    let respaldoUsado = false;
    const respaldo = () => {
      if (respaldoUsado) return;
      respaldoUsado = true;
      this.sintetizar(ef.id);
    };
    const audio = new Audio(ef.archivo);
    audio.onerror = respaldo;
    audio.play().catch(respaldo);
  }

  // Sonidos aproximados generados con Web Audio (respaldo si no hay .mp3)
  private sintetizar(id: string) {
    const ac = this.ac();
    const t = ac.currentTime;

    const tono = (tipo: OscillatorType, f1: number, f2: number, ini: number, dur: number, vol = 0.4) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = tipo;
      o.frequency.setValueAtTime(f1, t + ini);
      o.frequency.linearRampToValueAtTime(f2, t + ini + dur);
      g.gain.setValueAtTime(0.0001, t + ini);
      g.gain.exponentialRampToValueAtTime(vol, t + ini + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + ini + dur);
      o.connect(g).connect(ac.destination);
      o.start(t + ini);
      o.stop(t + ini + dur + 0.05);
    };

    const ruido = (dur: number, freqFiltro: number, vol: number, tipoFiltro: BiquadFilterType = 'lowpass') => {
      const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ac.createBufferSource();
      src.buffer = buf;
      const f = ac.createBiquadFilter();
      f.type = tipoFiltro;
      f.frequency.value = freqFiltro;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f).connect(g).connect(ac.destination);
      src.start(t);
    };

    switch (id) {
      case 'lluvia': ruido(2.5, 4000, 0.5, 'highpass'); break;
      case 'viento': ruido(2.5, 600, 0.8); break;
      case 'pajaro': for (let i = 0; i < 4; i++) tono('sine', 2200, 3200, i * 0.16, 0.12, 0.3); break;
      case 'perro': tono('sawtooth', 400, 250, 0, 0.15); tono('sawtooth', 400, 250, 0.25, 0.15); break;
      case 'gato': tono('sawtooth', 500, 900, 0, 0.35, 0.3); tono('sawtooth', 900, 500, 0.35, 0.4, 0.3); break;
      case 'vaca': tono('sawtooth', 130, 100, 0, 1.2, 0.35); break;
      case 'rana': for (let i = 0; i < 3; i++) tono('square', 180, 120, i * 0.22, 0.12, 0.25); break;
    }
  }

  // =====================================================================
  //  REPORTE DE PROGRESO -> Módulo "Logros y Reportes" (vista del padre)
  // =====================================================================
  private mostrarMensaje(destino: { set(v: string): void }, texto: string) {
    destino.set(texto);
    setTimeout(() => destino.set(''), 3500);
  }

  // Al salir del módulo o cerrar la pestaña del navegador se envía el resumen
  @HostListener('window:beforeunload')
  alCerrarNavegador() {
    this.reportarProgreso();
  }

  ngOnDestroy() {
    this.reportarProgreso();
  }

  /**
   * Envía un resumen de lo que hizo el alumno al ProgresoService. Solo se reporta
   * cuando quien juega es un alumno y hubo actividad real; luego se reinician los contadores.
   */
  private reportarProgreso() {
    const s = this.sesion;
    const actividades: { actividad: string; aciertos: number; intentos: number; estrellas: number }[] = [];

    if (s.trazos > 0 || s.guardados > 0) {
      actividades.push({
        actividad: 'Lienzo de dibujo',
        aciertos: Math.max(1, s.guardados),
        intentos: Math.max(1, s.guardados),
        estrellas: Math.min(5, Math.ceil(s.trazos / 10) + s.guardados)
      });
    }
    if (s.notas > 0) {
      const libre = s.melodiasIntentos === 0;
      actividades.push({
        actividad: 'Xilófono mágico',
        aciertos: libre ? 1 : s.melodiasOk,
        intentos: libre ? 1 : s.melodiasIntentos,
        estrellas: s.melodiasOk * 3 + Math.min(2, Math.floor(s.notas / 10))
      });
    }
    if (s.sonidos > 0) {
      actividades.push({
        actividad: 'Sonidos de animales',
        aciertos: 1,
        intentos: 1,
        estrellas: Math.min(3, Math.ceil(s.sonidos / 2))
      });
    }

    const esAlumno = this.auth.rolUsuario() === 'alumno';
    if (esAlumno && actividades.length > 0) {
      const totalMin = Math.max(1, Math.round((Date.now() - this.inicioSesion) / 60000));
      const minPorActividad = Math.max(1, Math.round(totalMin / actividades.length));
      const hoy = new Date().toISOString().slice(0, 10);
      for (const a of actividades) {
        this.progreso.registrarActividad({
          modulo: 'Arte y Sonidos',
          actividad: a.actividad,
          fecha: hoy,
          aciertos: a.aciertos,
          intentos: a.intentos,
          minutos: minPorActividad,
          estrellas: a.estrellas
        });
      }
    }

    this.sesion = { trazos: 0, guardados: 0, notas: 0, melodiasOk: 0, melodiasIntentos: 0, sonidos: 0 };
    this.inicioSesion = Date.now();
  }
}
