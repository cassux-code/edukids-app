import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  ArteConfig,
  ArteConfigService,
  EFECTOS_ARTE,
  MelodiaArte,
  NOTAS_ARTE,
  PestanasArte,
  RetoDibujo
} from '../../../services/arte-config.service';

type SeccionDocente = 'herramientas' | 'retos' | 'melodias' | 'sonidos' | 'avance';

/**
 * Panel docente del módulo Arte y Sonidos.
 * El maestro edita una COPIA de la configuración (draft) y solo se aplica
 * al estudiante cuando presiona "Guardar cambios".
 */
@Component({
  selector: 'app-docente-arte',
  standalone: true,
  imports: [FormsModule, RouterLink, DatePipe],
  templateUrl: './docente-arte.component.html',
  styleUrls: ['./docente-arte.component.css']
})
export class DocenteArteComponent {
  private arte = inject(ArteConfigService);

  seccion = signal<SeccionDocente>('herramientas');
  mensaje = signal('');

  // Datos en vivo del servicio
  estadisticas = this.arte.estadisticas;
  galeria = this.arte.galeria;

  // Copia editable de la configuración
  draft: ArteConfig = this.arte.copiaConfig();

  // Catálogos para las plantillas
  notas = NOTAS_ARTE;
  efectos = EFECTOS_ARTE;
  pestanasLista: { id: keyof PestanasArte; icono: string; texto: string; ayuda: string }[] = [
    { id: 'lienzo', icono: '🖌️', texto: 'Lienzo de dibujo', ayuda: 'Pintar libremente o con retos.' },
    { id: 'xilofono', icono: '🎹', texto: 'Xilófono mágico', ayuda: 'Tocar notas y melodías guiadas.' },
    { id: 'sonidos', icono: '🔊', texto: 'Sonidos y animales', ayuda: 'Efectos de naturaleza y animales.' },
    { id: 'galeria', icono: '🖼️', texto: 'Galería "Mis dibujos"', ayuda: 'Guardar y ver los dibujos del alumno.' }
  ];

  // Formularios temporales
  nuevoColor = '#14b8a6';
  nuevoReto = { titulo: '', emoji: '🎨', descripcion: '' };
  nuevaMelodia = { nombre: '', emoji: '🎶', notas: [] as number[] };

  cambiarSeccion(s: SeccionDocente) {
    this.seccion.set(s);
  }

  // ---------- Herramientas ----------
  agregarColor() {
    const c = this.nuevoColor.toLowerCase();
    if (!this.draft.colores.includes(c)) this.draft.colores.push(c);
  }

  quitarColor(i: number) {
    if (this.draft.colores.length > 1) this.draft.colores.splice(i, 1);
  }

  // ---------- Retos ----------
  agregarReto() {
    const titulo = this.nuevoReto.titulo.trim();
    if (!titulo) {
      this.avisar('Escribe un título para el reto.');
      return;
    }
    const reto: RetoDibujo = {
      id: 'reto-' + Date.now(),
      titulo,
      emoji: this.nuevoReto.emoji.trim() || '🎨',
      descripcion: this.nuevoReto.descripcion.trim(),
      activo: true
    };
    this.draft.retos.push(reto);
    this.nuevoReto = { titulo: '', emoji: '🎨', descripcion: '' };
  }

  eliminarReto(id: string) {
    this.draft.retos = this.draft.retos.filter(r => r.id !== id);
  }

  // ---------- Melodías ----------
  agregarNotaAMelodia(i: number) {
    if (this.nuevaMelodia.notas.length < 16) this.nuevaMelodia.notas.push(i);
  }

  quitarUltimaNota() {
    this.nuevaMelodia.notas.pop();
  }

  agregarMelodia() {
    const nombre = this.nuevaMelodia.nombre.trim();
    if (!nombre || this.nuevaMelodia.notas.length < 2) {
      this.avisar('Escribe un nombre y elige al menos 2 notas.');
      return;
    }
    const mel: MelodiaArte = {
      id: 'mel-' + Date.now(),
      nombre,
      emoji: this.nuevaMelodia.emoji.trim() || '🎶',
      notas: [...this.nuevaMelodia.notas],
      activa: true
    };
    this.draft.melodias.push(mel);
    this.nuevaMelodia = { nombre: '', emoji: '🎶', notas: [] };
  }

  eliminarMelodia(id: string) {
    this.draft.melodias = this.draft.melodias.filter(m => m.id !== id);
  }

  nombreNota(i: number): string {
    return this.notas[i]?.nombre ?? '';
  }

  // ---------- Sonidos ----------
  efectoActivo(id: string): boolean {
    return this.draft.efectosActivos.includes(id);
  }

  alternarEfecto(id: string) {
    this.draft.efectosActivos = this.efectoActivo(id)
      ? this.draft.efectosActivos.filter(e => e !== id)
      : [...this.draft.efectosActivos, id];
  }

  // ---------- Guardar / restaurar ----------
  guardar() {
    this.arte.guardarConfig(this.draft);
    this.draft = this.arte.copiaConfig();
    this.avisar('✅ Cambios guardados. El estudiante ya los verá.');
  }

  restaurar() {
    if (!confirm('¿Restaurar la configuración original del módulo?')) return;
    this.draft = this.arte.restaurarConfig();
    this.avisar('Configuración restaurada.');
  }

  // ---------- Avance del estudiante ----------
  eliminarDibujo(id: string) {
    this.arte.eliminarDibujo(id);
  }

  reiniciarAvance() {
    if (!confirm('¿Borrar estadísticas y dibujos del estudiante?')) return;
    this.arte.reiniciarEstadisticas();
    this.arte.vaciarGaleria();
    this.avisar('Avance reiniciado.');
  }

  private avisar(texto: string) {
    this.mensaje.set(texto);
    setTimeout(() => this.mensaje.set(''), 3500);
  }
}
