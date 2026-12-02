import { Component, computed, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

interface ModuloCard {
  icono: string;
  titulo: string;
  descripcion: string;
  boton: string;
  ruta: string;
}

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './inicio.component.html',
  styleUrls: ['./inicio.component.css']
})
export class InicioComponent {
  auth = inject(AuthService);

  constructor() {
    effect(() => {
      console.log('ROL ACTUAL EN INICIO:', this.auth.rolUsuario());
      console.log('AUTENTICADO:', this.auth.autenticado());
    });
  }

  modulos = computed<ModuloCard[]>(() => {
    const rol = (this.auth.rolUsuario() || '').toString().trim().toLowerCase();

    if (rol === 'maestro' || rol === 'docente') {
      return [
        {
          icono: '🛡️',
          titulo: 'Módulo: Perfiles y Roles',
          descripcion: 'Gestión de usuarios, roles (Padre, Maestro, Alumno) y control de sesiones seguras.',
          boton: 'Gestionar Acceso',
          ruta: '/perfiles-roles'
        },
        {
          icono: '/images/icono-edukids_DMatematica.png',
          titulo: 'Módulo Docente: Matemáticas',
          descripcion: 'Configura actividades, metas, figuras geométricas y revisa el avance del estudiante.',
          boton: 'Gestionar Módulo',
          ruta: '/docente-matematicas'
        },
        {
          icono: '/images/icono-edukids_DArtes.png',
          titulo: 'Módulo Docente: Arte y Sonidos',
          descripcion: 'Configura el lienzo, retos de dibujo, melodías y sonidos, y revisa los dibujos del estudiante.',
          boton: 'Gestionar Módulo',
          ruta: '/docente-arte'
        }
      ];
    }

    if (rol === 'padre' || rol === 'papá' || rol === 'mamá') {
      return [
        {
          icono: '📊',
          titulo: 'Módulo: Logros y Reportes',
          descripcion: 'Colección de insignias, estrellas acumuladas y reportes de progreso para papás.',
          boton: '¡Ver Avances!',
          ruta: '/logros-reportes'
        }
      ];
    }

    if (rol === 'alumno') {
      return [
        {
          icono: '📚',
          titulo: 'Módulo: Vocabulario',
          descripcion: 'Abecedario interactivo, tarjetas mágicas y minijuegos de palabras.',
          boton: '¡A Jugar!',
          ruta: '/vocabularios'
        },
        {
          icono: '/images/icono-edukids_EMatematica.png',
          titulo: 'Módulo: Matemáticas',
          descripcion: 'Minijuegos de sumas con manzanas, restas con peras, conteo de estrellas y formas geométricas.',
          boton: '¡Explorar!',
          ruta: '/estudiante-matematicas'
        },
        {
          icono: '/images/icono-edukids_EArtes.png',
          titulo: 'Módulo: Arte y Sonidos',
          descripcion: 'Lienzo de dibujo digital mágico, xilófono y sonidos de animales.',
          boton: '¡Crear!',
          ruta: '/arte-sonido'
        }
      ];
    }

    return [];
  });
}
