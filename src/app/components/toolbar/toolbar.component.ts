import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { SesionService } from '../../services/sesion.service';

@Component({
  selector: 'app-toolbar',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './toolbar.component.html',
  styleUrls: ['./toolbar.component.css']
})
export class ToolbarComponent {
  readonly auth = inject(AuthService);
  readonly sesion = inject(SesionService);

  readonly rolTexto = computed(() => {
    switch (this.auth.rolUsuario()) {
      case 'padre': return 'Padre / Madre';
      case 'maestro': return 'Docente';
      case 'alumno': return 'Estudiante';
      default: return '';
    }
  });

  readonly icono = computed(() => {
    switch (this.auth.rolUsuario()) {
      case 'padre': return '👨‍👩‍👧';
      case 'maestro': return '👩‍🏫';
      case 'alumno': return '🧒';
      default: return '👤';
    }
  });

  abrirConfirmacion(dialogo: HTMLDialogElement): void {
    dialogo.showModal();
  }

  cerrarSesion(dialogo: HTMLDialogElement): void {
    dialogo.close();
    this.sesion.cerrarSesion();
  }
}
