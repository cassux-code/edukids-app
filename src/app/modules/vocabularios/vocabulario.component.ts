import { Component, EventEmitter, OnDestroy, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ContenidosService } from './services/contenidos.service';
import { MascotaGuiaComponent } from './shared/mascota-guia/mascota-guia.component';
import { AbecedarioComponent } from './abecedario/abecedario.component';
import { FlashcardsComponent } from './flashcards/flashcards.component';
import { JuegosComponent } from './juegos/juegos.component';
import { PanelDocenteComponent } from './panel-docente/panel-docente.component';

type VocabTab = 'abecedario' | 'flashcards' | 'juegos' | 'docente';

interface VocabTabConfig {
  id: Exclude<VocabTab, 'docente'>;
  emoji: string;
  label: string;
}

const INTRO_VISTA_KEY = 'vocab_intro_vista_modulo';

@Component({
  selector: 'app-vocabulario',
  standalone: true,
  imports: [
    CommonModule,
    MascotaGuiaComponent,
    AbecedarioComponent,
    FlashcardsComponent,
    JuegosComponent,
    PanelDocenteComponent,
  ],
  templateUrl: './vocabulario.component.html',
  styleUrls: ['./vocabulario.component.css'],
})
export class VocabularioComponent implements OnDestroy {
  @Output() volver = new EventEmitter<void>();

  /** Pestañas del alumno; mismo patrón de lista que el módulo de Matemáticas. */
  readonly tabs: VocabTabConfig[] = [
    { id: 'abecedario', emoji: '🔡', label: 'Abecedario' },
    { id: 'flashcards', emoji: '🃏', label: 'Flashcards' },
    { id: 'juegos', emoji: '🎮', label: 'Juegos' },
  ];

  tabActiva: VocabTab = 'abecedario';
  modoDocente = false;
  reducirMovimiento = false;
  mensajeBienvenida = '';

  constructor(
    public contenidos: ContenidosService,
    private router: Router,
  ) {
    this.mostrarBienvenidaSiEsNueva();
  }

  ngOnDestroy(): void {
    this.detenerVoz();
  }

  private mostrarBienvenidaSiEsNueva(): void {
    try {
      if (!localStorage.getItem(INTRO_VISTA_KEY)) {
        this.mensajeBienvenida = '¡Hola! Soy Tucán, tu guía. Aquí aprenderás letras, palabras y jugaremos juntos.';
        localStorage.setItem(INTRO_VISTA_KEY, '1');
        this.contenidos.speak(this.mensajeBienvenida);
      }
    } catch {
      this.mensajeBienvenida = '¡Hola! Soy Tucán, tu guía de Vocabulario.';
    }
  }

  private detenerVoz(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  cambiarTab(tab: VocabTab): void {
    this.tabActiva = tab;
  }

  /**
   * Alterna el panel docente. El proyecto no expone todavía un sistema de
   * roles real (AuthService.rolUsuario no está conectado al login), por lo
   * que este control queda desacoplado como simple interruptor local y debe
   * reemplazarse por una verificación de rol real cuando exista.
   */
  toggleModoDocente(): void {
    this.modoDocente = !this.modoDocente;
    if (this.modoDocente) this.tabActiva = 'docente';
    else this.tabActiva = 'abecedario';
  }

  toggleReducirMovimiento(): void {
    this.reducirMovimiento = !this.reducirMovimiento;
  }

  cambiarVelocidadVoz(valor: string): void {
    this.contenidos.velocidadVoz = Number(valor);
  }

  repetirBienvenida(): void {
    this.contenidos.speak(this.mensajeBienvenida || 'Bienvenido al módulo de Vocabulario.');
  }

  /**
   * Antes solo emitía `volver`, que nadie escucha porque el módulo se carga
   * por ruta (/vocabularios): el botón no hacía nada. Ahora corta la voz y
   * navega al inicio, igual que Matemáticas; el evento se conserva por si el
   * componente se usa embebido.
   */
  onVolverMenu(): void {
    this.detenerVoz();
    this.volver.emit();
    this.router.navigate(['/inicio']);
  }
}
