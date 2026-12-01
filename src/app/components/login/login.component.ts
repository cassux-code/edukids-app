
import {
  Component,
  inject,
  signal,
  viewChild,
  DestroyRef
} from '@angular/core';

import { FormsModule, NgForm } from '@angular/forms';
import { Router } from '@angular/router';

import { AuthService } from '../../services/auth.service';
import { IntentosService } from '../../services/intentos.service';

import type { RolUsuario } from '../../models/usuario.model';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {

  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly intentos = inject(IntentosService);
  private readonly destroyRef = inject(DestroyRef);

  private formulario = viewChild<NgForm>('formAdulto');

  // Reloj para actualizar el contador de bloqueo
  private readonly reloj = signal(Date.now());

  // Modalidades de acceso
  modoAcceso = signal<RolUsuario>('padre');

  perfiles: {
    rol: RolUsuario;
    icono: string;
    nombre: string;
  }[] = [
    {
      rol: 'padre',
      icono: '👨‍👩‍👧',
      nombre: 'Padres'
    },
    {
      rol: 'maestro',
      icono: '👩‍🏫',
      nombre: 'Maestros'
    },
    {
      rol: 'alumno',
      icono: '🧒',
      nombre: 'Niños'
    }
  ];

  // Credenciales para adultos
  correoInput = '';
  passwordInput = '';

  mostrarPassword = signal(false);
  enviando = signal(false);

  // PIN visual para alumnos
  opcionesPin = [
    { emoji: '⭐', nombre: 'Estrella' },
    { emoji: '🐱', nombre: 'Gato' },
    { emoji: '🌈', nombre: 'Arcoíris' },
    { emoji: '⚽', nombre: 'Pelota' },
    { emoji: '🐸', nombre: 'Rana' },
    { emoji: '🚀', nombre: 'Cohete' }
  ];

  pinVisual = signal<string[]>([]);

  // Mensajes de alerta
  mensajeAlerta = signal('');
  tipoAlerta = signal<'success' | 'error' | ''>('');

  constructor() {

    const temporizador = setInterval(() => {

      this.reloj.set(Date.now());

    }, 1000);

    // Eliminar el temporizador al abandonar el login
    this.destroyRef.onDestroy(() => {

      clearInterval(temporizador);

    });
  }

  // Cambiar el tipo de acceso
  cambiarModo(modo: RolUsuario): void {

    if (
      this.enviando() ||
      this.modoAcceso() === modo
    ) return;

    this.limpiarFormulario();
    this.modoAcceso.set(modo);
  }

  // Limpiar credenciales y mensajes
  limpiarFormulario(): void {

    this.formulario()?.resetForm({
      correo: '',
      password: ''
    });

    this.correoInput = '';
    this.passwordInput = '';

    this.mostrarPassword.set(false);
    this.pinVisual.set([]);

    this.limpiarAlerta();
  }

  limpiarAlerta(): void {

    this.mensajeAlerta.set('');
    this.tipoAlerta.set('');
  }

  // Mostrar u ocultar contraseña
  alternarPassword(): void {

    this.mostrarPassword.update(
      valor => !valor
    );
  }

  // Seleccionar un emoji
  seleccionarImagen(imagen: string): void {

    if (
      this.enviando() ||
      this.segundosBloqueo() > 0
    ) return;

    if (this.pinVisual().length < 4) {

      this.pinVisual.update(
        pin => [...pin, imagen]
      );

      this.limpiarAlerta();
    }
  }

  // Eliminar el último emoji
  quitarUltimaImagen(): void {

    if (this.enviando()) return;

    this.pinVisual.update(
      pin => pin.slice(0, -1)
    );

    this.limpiarAlerta();
  }

  // Reiniciar el PIN
  reiniciarPin(): void {

    if (this.enviando()) return;

    this.pinVisual.set([]);

    this.limpiarAlerta();
  }

  // ==============================
  // CONTROL DE INTENTOS FALLIDOS
  // ==============================

  private claveIntentos(): string {

    if (this.modoAcceso() === 'alumno') {

      return this.intentos.claveAlumno();
    }

    return this.intentos.claveAdulto(
      this.correoInput
    );
  }

  // Segundos restantes del bloqueo
  segundosBloqueo(): number {

    this.reloj();

    return this.intentos.segundos(
      this.claveIntentos()
    );
  }

  // Gestionar el resultado de autenticación
  private intentarAcceso(
    autenticar: () => boolean,
    mensajeError: string
  ): void {

    const clave = this.claveIntentos();

    if (this.intentos.segundos(clave) > 0) return;

    if (autenticar()) {

      // Reiniciar contador si las credenciales son correctas
      this.intentos.limpiar(clave);

      void this.accesoConcedido();

    } else {

      // Registrar intento incorrecto
      this.intentos.registrarFallo(clave);

      if (this.modoAcceso() === 'alumno') {

        this.pinVisual.set([]);
      }

      if (this.intentos.segundos(clave) > 0) {

        this.limpiarAlerta();

      } else {

        this.mostrarError(mensajeError);
      }
    }

    this.reloj.set(Date.now());
  }

  // ==============================
  // AUTENTICACIÓN DE ADULTOS
  // ==============================

  onLoginAdulto(form: NgForm): void {

    const rol = this.modoAcceso();

    if (
      this.enviando() ||
      rol === 'alumno' ||
      this.segundosBloqueo() > 0
    ) return;

    if (!form.valid) {

      form.control.markAllAsTouched();

      return;
    }

    this.intentarAcceso(
      () => this.authService.loginAdulto(
        this.correoInput,
        this.passwordInput,
        rol
      ),
      'Correo o contraseña incorrectos para este tipo de acceso.'
    );
  }

  // ==============================
  // AUTENTICACIÓN INFANTIL
  // ==============================

  onLoginAlumno(): void {

    if (
      this.enviando() ||
      this.modoAcceso() !== 'alumno' ||
      this.pinVisual().length !== 4 ||
      this.segundosBloqueo() > 0
    ) return;

    const pin = this.pinVisual().join('');

    this.intentarAcceso(
      () => this.authService.loginAlumno(pin),
      '¡Inténtalo otra vez! Tus imágenes no coinciden.'
    );
  }

  // ==============================
  // ACCESO CONCEDIDO
  // ==============================

  private async accesoConcedido(): Promise<void> {

    this.enviando.set(true);
    this.tipoAlerta.set('success');

    this.mensajeAlerta.set(
      `¡Bienvenido, ${this.authService.nombreUsuario()}!`
    );

    try {

      const navegacion =
        await this.router.navigate(['/inicio']);

      if (!navegacion) {

        throw new Error(
          'No se pudo acceder al inicio'
        );
      }

    } catch {

      this.authService.logout();

      this.mostrarError(
        'No se pudo iniciar la sesión. Inténtalo nuevamente.'
      );

    } finally {

      this.enviando.set(false);
    }
  }

  // Mostrar mensajes de error
  private mostrarError(mensaje: string): void {

    this.tipoAlerta.set('error');
    this.mensajeAlerta.set(mensaje);
  }
}
