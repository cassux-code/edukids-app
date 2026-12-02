import { Injectable } from '@angular/core';

export interface InsigniaLogro {
  id: string;
  titulo: string;
  descripcion: string;
  icono: string;
  requisito: string;
  desbloqueada: boolean;
  fechaDesbloqueo?: string;
}

export interface ResumenMetricas {
  nombreEstudiante: string;
  estrellasAcumuladas: number;
  tiempoJuegoMinutos: number;
  aciertosTotales: number;
  intentosTotales: number;
  precisionPorcentaje: number;
  ultimaActualizacion: string;
}

const STORAGE_METRICAS_KEY = 'edukids_modulo5_metricas_v1';
const STORAGE_INSIGNIAS_KEY = 'edukids_modulo5_insignias_v1';
const STORAGE_MATH_PROGRESS_KEY = 'edukids_math_student_progress_v2';

@Injectable({
  providedIn: 'root'
})
export class ProgresoGamificacionService {
  private readonly catalogoInsigniasBase: InsigniaLogro[] = [
    {
      id: 'primeros-pasos',
      titulo: 'Primeros Pasos',
      descripcion: 'Completaste tus primeras actividades en EduKids.',
      icono: '🌟',
      requisito: 'Acumular al menos 5 estrellas',
      desbloqueada: false
    },
    {
      id: 'mente-agil',
      titulo: 'Mente Ágil',
      descripcion: 'Demostraste gran precisión en tus respuestas.',
      icono: '🎯',
      requisito: 'Alcanzar 80% o más de precisión',
      desbloqueada: false
    },
    {
      id: 'explorador-constante',
      titulo: 'Explorador Constante',
      descripcion: 'Dedicaste tiempo continuo de aprendizaje.',
      icono: '⏱️',
      requisito: 'Sumar 15 minutos o más de juego',
      desbloqueada: false
    },
    {
      id: 'campeon-edukids',
      titulo: 'Campeón EduKids',
      descripcion: 'Dominaste múltiples actividades del nivel inicial.',
      icono: '🏆',
      requisito: 'Acumular 25 estrellas o más',
      desbloqueada: false
    }
  ];

  getMetricas(): ResumenMetricas {
    let base: ResumenMetricas = {
      nombreEstudiante: 'Alumno',
      estrellasAcumuladas: 10,
      tiempoJuegoMinutos: 16,
      aciertosTotales: 8,
      intentosTotales: 10,
      precisionPorcentaje: 80,
      ultimaActualizacion: new Date().toLocaleString('es-EC')
    };

    try {
      const raw = localStorage.getItem(STORAGE_METRICAS_KEY);
      if (raw) {
        base = { ...base, ...JSON.parse(raw) };
      }

      const mathRaw = localStorage.getItem(STORAGE_MATH_PROGRESS_KEY);
      if (mathRaw) {
        const math = JSON.parse(mathRaw);
        const puntosMath =
          (Number(math.sumsScore) || 0) +
          (Number(math.subtractionsScore) || 0) +
          (Number(math.countScore) || 0) +
          (Number(math.shapesScore) || 0);

        if (puntosMath > 0) {
          base.estrellasAcumuladas = Math.max(base.estrellasAcumuladas, puntosMath * 2);
          base.aciertosTotales = Math.max(base.aciertosTotales, puntosMath);
          base.intentosTotales = Math.max(base.intentosTotales, puntosMath + 1);
        }
      }
    } catch {
      // Mantiene valores base si ocurre algún error de lectura
    }

    base.precisionPorcentaje = this.calcularPrecision(base.aciertosTotales, base.intentosTotales);
    return base;
  }

  guardarMetricas(metricas: ResumenMetricas): void {
    const actualizadas: ResumenMetricas = {
      ...metricas,
      precisionPorcentaje: this.calcularPrecision(metricas.aciertosTotales, metricas.intentosTotales),
      ultimaActualizacion: new Date().toLocaleString('es-EC')
    };
    localStorage.setItem(STORAGE_METRICAS_KEY, JSON.stringify(actualizadas));
    this.actualizarInsignias(actualizadas);
  }

  calcularPrecision(aciertos: number, intentos: number): number {
    if (!intentos || intentos <= 0) return 0;
    return Math.min(100, Math.round((aciertos / intentos) * 100));
  }

  getInsignias(): InsigniaLogro[] {
    const metricas = this.getMetricas();
    try {
      const raw = localStorage.getItem(STORAGE_INSIGNIAS_KEY);
      const lista = raw
        ? (JSON.parse(raw) as InsigniaLogro[])
        : this.catalogoInsigniasBase.map(i => ({ ...i }));
      return this.evaluarReglas(lista, metricas);
    } catch {
      return this.evaluarReglas(this.catalogoInsigniasBase.map(i => ({ ...i })), metricas);
    }
  }

  reiniciarProgreso(): void {
    localStorage.removeItem(STORAGE_METRICAS_KEY);
    localStorage.removeItem(STORAGE_INSIGNIAS_KEY);
  }

  private actualizarInsignias(metricas: ResumenMetricas): void {
    const evaluadas = this.evaluarReglas(
      this.catalogoInsigniasBase.map(i => ({ ...i })),
      metricas
    );
    localStorage.setItem(STORAGE_INSIGNIAS_KEY, JSON.stringify(evaluadas));
  }

  private evaluarReglas(lista: InsigniaLogro[], m: ResumenMetricas): InsigniaLogro[] {
    const hoy = new Date().toLocaleDateString('es-EC');
    return lista.map(ins => {
      let cumple = false;
      if (ins.id === 'primeros-pasos') cumple = m.estrellasAcumuladas >= 5;
      if (ins.id === 'mente-agil') cumple = m.precisionPorcentaje >= 80 && m.intentosTotales > 0;
      if (ins.id === 'explorador-constante') cumple = m.tiempoJuegoMinutos >= 15;
      if (ins.id === 'campeon-edukids') cumple = m.estrellasAcumuladas >= 25;

      return {
        ...ins,
        desbloqueada: cumple,
        fechaDesbloqueo: cumple ? (ins.fechaDesbloqueo || hoy) : undefined
      };
    });
  }
}
