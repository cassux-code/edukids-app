import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule, type NgForm } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { UsuariosService, EMOJIS_PIN, type RolGestionable, type UsuarioListado, type ResultadoGestion } from '../../services/usuarios.service';
import type { RolUsuario } from '../../models/usuario.model';

@Component({
  selector: 'app-perfiles-roles',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './perfiles-roles.component.html',
  styleUrls: ['./perfiles-roles.component.css'],
})
export class PerfilesRolesComponent {
  private readonly auth = inject(AuthService);
  readonly usuarios = inject(UsuariosService);
  readonly puedeGestionar = computed(() => this.auth.tieneRol('maestro') && !this.usuarios.aviso());
  readonly busqueda = signal('');
  readonly filtroRol = signal<RolUsuario | 'todos'>('todos');
  readonly filtroEstado = signal<'todos' | 'activos' | 'inactivos'>('todos');
  readonly pagina = signal(1);
  readonly porPagina = 12;
  readonly totales = computed(() => {
    const lista = this.usuarios.listado();
    return {
      todos: lista.length,
      alumno: lista.filter(u => u.rol === 'alumno').length,
      padre: lista.filter(u => u.rol === 'padre').length,
      maestro: lista.filter(u => u.rol === 'maestro').length,
    };
  });
  readonly filtrados = computed(() => {
    const q = this.normalizar(this.busqueda());
    const rol = this.filtroRol();
    const estado = this.filtroEstado();
    return this.usuarios.listado().filter(u =>
      (rol === 'todos' || u.rol === rol) &&
      (estado === 'todos' || u.activo === (estado === 'activos')) &&
      this.normalizar(`${u.nombre} ${u.correo ?? ''} ${u.id}`).includes(q)
    );
  });
  readonly paginas = computed(() => Math.max(1, Math.ceil(this.filtrados().length / this.porPagina)));
  readonly paginaActual = computed(() => Math.min(this.pagina(), this.paginas()));
  readonly visibles = computed(() => {
    const inicio = (this.paginaActual() - 1) * this.porPagina;
    return this.filtrados().slice(inicio, inicio + this.porPagina);
  });

  readonly roles: { valor: RolUsuario | 'todos'; nombre: string }[] = [
    { valor: 'todos', nombre: 'Todos' },
    { valor: 'alumno', nombre: 'Alumnos' },
    { valor: 'padre', nombre: 'Padres' },
    { valor: 'maestro', nombre: 'Maestros' },
  ];
  readonly permisos = [
    { modulo: 'Inicio', alumno: true, padre: true, maestro: true },
    { modulo: 'Vocabulario', alumno: true, padre: false, maestro: false },
    { modulo: 'Matemáticas estudiante', alumno: true, padre: false, maestro: false },
    { modulo: 'Arte y sonidos', alumno: true, padre: false, maestro: false },
    { modulo: 'Matemáticas docente', alumno: false, padre: false, maestro: true },
    { modulo: 'Logros y reportes', alumno: false, padre: true, maestro: false },
    { modulo: 'Perfiles y roles', alumno: false, padre: false, maestro: true },
  ];

  readonly emojis = EMOJIS_PIN;
  readonly formularioAbierto = signal(false);
  readonly editando = signal<string | null>(null);
  readonly pin = signal<string[]>([]);
  readonly mensaje = signal<ResultadoGestion | null>(null);
  readonly errorFormulario = signal('');
  rolForm: RolGestionable = 'alumno';
  nombreForm = '';
  correoForm = '';
  claveForm = '';

  private normalizar(texto: string): string {
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  buscar(valor: string): void { this.busqueda.set(valor); this.pagina.set(1); }
  cambiarRol(rol: RolUsuario | 'todos'): void { this.filtroRol.set(rol); this.pagina.set(1); }
  cambiarEstadoFiltro(estado: 'todos' | 'activos' | 'inactivos'): void { this.filtroEstado.set(estado); this.pagina.set(1); }
  moverPagina(delta: number): void { this.pagina.set(Math.max(1, Math.min(this.paginas(), this.paginaActual() + delta))); }

  etiquetaRol(rol: RolUsuario): string {
    return rol === 'alumno' ? 'Alumno' : rol === 'padre' ? 'Padre / Madre' : 'Maestro';
  }
  iconoRol(rol: RolUsuario): string {
    return rol === 'alumno' ? '🧒' : rol === 'padre' ? '👨‍👩‍👧' : '👩‍🏫';
  }

  nuevoUsuario(): void {
    if (!this.puedeGestionar()) return;
    this.prepararFormulario();
    this.editando.set(null);
    this.rolForm = 'alumno';
    this.nombreForm = '';
    this.correoForm = '';
    this.formularioAbierto.set(true);
  }

  editarUsuario(u: UsuarioListado): void {
    if (!this.puedeGestionar() || u.rol === 'maestro') return;
    this.prepararFormulario();
    this.editando.set(u.id);
    this.rolForm = u.rol;
    this.nombreForm = u.nombre;
    this.correoForm = u.correo ?? '';
    this.formularioAbierto.set(true);
  }

  private prepararFormulario(): void {
    this.mensaje.set(null);
    this.errorFormulario.set('');
    this.claveForm = '';
    this.pin.set([]);
  }

  cancelar(): void {
    this.formularioAbierto.set(false);
    this.editando.set(null);
    this.prepararFormulario();
    this.nombreForm = '';
    this.correoForm = '';
  }

  cambiarRolForm(rol: RolGestionable): void {
    if (this.editando()) return;
    this.rolForm = rol;
    this.correoForm = '';
    this.claveForm = '';
    this.pin.set([]);
    this.errorFormulario.set('');
  }

  agregarEmoji(emoji: string): void {
    if (this.pin().length < 4 && this.emojis.some(e => e.emoji === emoji)) {
      this.pin.update(p => [...p, emoji]);
    }
  }
  borrarEmoji(): void { this.pin.update(p => p.slice(0, -1)); }
  reiniciarPin(): void { this.pin.set([]); }

  guardar(form: NgForm): void {
    if (!this.puedeGestionar() || !this.formularioAbierto()) return;
    if (!form.valid) {
      form.control.markAllAsTouched();
      this.errorFormulario.set('Revisa los datos del formulario.');
      return;
    }
    const datos = {
      rol: this.rolForm,
      nombre: this.nombreForm,
      correo: this.correoForm,
      clave: this.claveForm,
      pin: this.pin().join(''),
    };
    const id = this.editando();
    const resultado = id ? this.usuarios.editar(id, datos) : this.usuarios.crear(datos);
    if (!resultado.ok) {
      this.errorFormulario.set(resultado.mensaje);
      return;
    }
    this.cancelar();
    this.mensaje.set(resultado);
    this.busqueda.set('');
    this.filtroRol.set('todos');
    this.filtroEstado.set('todos');
    this.pagina.set(id ? 1 : this.paginas());
  }

  cambiarEstado(u: UsuarioListado): void {
    if (!this.puedeGestionar() || u.rol === 'maestro') return;
    const accion = u.activo ? 'desactivar' : 'activar';
    if (!window.confirm(`¿Deseas ${accion} la cuenta de ${u.nombre}?`)) return;
    this.mensaje.set(this.usuarios.cambiarEstado(u.id, !u.activo));
  }
}
