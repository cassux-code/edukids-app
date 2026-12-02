import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  InsigniaLogro,
  ProgresoGamificacionService,
  ResumenMetricas
} from '../../services/progreso-gamificacion.service';

@Component({
  selector: 'app-progreso-gamificacion',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './progreso-gamificacion.component.html',
  styleUrls: ['./progreso-gamificacion.component.css']
})
export class ProgresoGamificacionComponent implements OnInit {
  activeTab: 'metricas' | 'insignias' | 'reporte' = 'metricas';
  metricas!: ResumenMetricas;
  insignias: InsigniaLogro[] = [];
  observacionDocente: string = 'El estudiante demuestra avance constante y entusiasmo en las actividades interactivas.';
  mensajeEstado: string = '';

  constructor(
    private progresoService: ProgresoGamificacionService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.cargarTodo();
  }

  cargarTodo(): void {
    this.metricas = this.progresoService.getMetricas();
    this.insignias = this.progresoService.getInsignias();
  }

  cambiarPestana(tab: 'metricas' | 'insignias' | 'reporte'): void {
    this.activeTab = tab;
    this.mensajeEstado = '';
    this.cargarTodo();
  }

  simularActividadCompletada(): void {
    const actualizadas: ResumenMetricas = {
      ...this.metricas,
      estrellasAcumuladas: this.metricas.estrellasAcumuladas + 3,
      tiempoJuegoMinutos: this.metricas.tiempoJuegoMinutos + 4,
      aciertosTotales: this.metricas.aciertosTotales + 3,
      intentosTotales: this.metricas.intentosTotales + 3,
      precisionPorcentaje: 0,
      ultimaActualizacion: ''
    };
    this.progresoService.guardarMetricas(actualizadas);
    this.cargarTodo();
    this.mensajeEstado = '¡Progreso actualizado! Se sumaron +3 estrellas y +4 minutos de juego.';
  }

  reiniciarDatos(): void {
    this.progresoService.reiniciarProgreso();
    this.cargarTodo();
    this.mensajeEstado = 'Métricas e insignias restablecidas a los valores iniciales.';
  }

  exportarReportePDF(): void {
    window.print();
  }

  volverInicio(): void {
    this.router.navigate(['/inicio']);
  }

  get insigniasDesbloqueadas(): number {
    return this.insignias.filter(i => i.desbloqueada).length;
  }
}
