import { Injectable } from '@angular/core';

export interface MathTabConfig {
  id: string;        // ej. 'sums', 'subtractions', 'count', 'shapes', 'videos',
  label: string;     // ej. 'Sumas con Manzanas'
  topic: 'sums' | 'subtractions' | 'count' | 'shapes' | 'videos' | 'custom';
  emoji: string;
  description: string;
  enabled: boolean;
}

export interface MathVideoResource {
  id: string;
  title: string;
  topic: 'sums' | 'subtractions' | 'count' | 'general';
  youtubeUrl: string;
  enabled: boolean;
}

export interface TeacherShapeItem {
  name: string;
  key: string;
  image: string;
  enabled: boolean;
}

export interface StudentProgressSnapshot {
  sumsScore: number;
  subtractionsScore: number;
  countScore: number;
  shapesScore: number;
  lastUpdated: string;
}

export type ProgressByStudent = Record<string, StudentProgressSnapshot>;

export interface MathModuleConfig {
  goalPerActivity: number;
  maxSumOperand: number;
  maxCountStars: number;
  tabs: MathTabConfig[];
  videos: MathVideoResource[];
  shapes: TeacherShapeItem[];
}

const STORAGE_CONFIG_KEY = 'edukids_math_teacher_config_v2';
const STORAGE_PROGRESS_KEY = 'edukids_math_student_progress_v2';

const DEFAULT_TABS: MathTabConfig[] = [
  {
    id: 'sums',
    label: 'Sumas con Manzanas',
    topic: 'sums',
    emoji: '🍎',
    description: 'Agrupación y suma visual con manzanas.',
    enabled: true
  },
  {
    id: 'subtractions',
    label: 'Resta con Peras',
    topic: 'subtractions',
    emoji: '🍐',
    description: 'Sustracción visual retirando peras.',
    enabled: true
  },
  {
    id: 'count',
    label: 'Conteo de Estrellas',
    topic: 'count',
    emoji: '⭐',
    description: 'Conteo ordenado y reconocimiento de cantidades.',
    enabled: true
  },
  {
    id: 'shapes',
    label: 'Formas Geométricas',
    topic: 'shapes',
    emoji: '🔺',
    description: 'Identificación visual y auditiva de figuras.',
    enabled: true
  },
  {
    id: 'videos',
    label: 'Videos Educativos',
    topic: 'videos',
    emoji: '🎬',
    description: 'Capsulas audiovisuales de apoyo seleccionadas por el docente.',
    enabled: true
  }
];

const DEFAULT_VIDEOS: MathVideoResource[] = [
  {
    id: 'vid-contar-1',
    title: '| Aprender a Contar del 1 al 10 | Aprender Palabras ',
    topic: 'count',
    youtubeUrl: 'https://youtu.be/gf3RDfQ8tJw',
    enabled: true
  },
  {
    id: 'vid-contar-2',
    title: 'Aprende a escribir y a contar los números del 1 al 10',
    topic: 'count',
    youtubeUrl: 'https://youtu.be/qHkEDhTaPnk',
    enabled: true
  },
  {
    id: 'vid-contar-3',
    title: '| Problemas para preescolar | Pensamiento matemático |',
    topic: 'count',
    youtubeUrl: 'https://youtu.be/G74aqES_i_M',
    enabled: true
  },
  {
    id: 'vid-contar-4',
    title: 'PRINCIPIOS DEL CONTEO',
    topic: 'count',
    youtubeUrl: 'https://youtu.be/UQq_VFFUkzI',
    enabled: true
  }
];

const DEFAULT_SHAPES: TeacherShapeItem[] = [
  { name: 'CÍRCULO', key: 'circulo', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSECtlix7MwrT0KdHeRBRcSKR7bt97WYK9zCZDJ4iv8VQ&s=10', enabled: true },
  { name: 'CUADRADO', key: 'cuadrado', image: 'https://charatoon.com/photo/7147.png', enabled: true },
  { name: 'TRIÁNGULO', key: 'triangulo', image: 'https://illustoon.com/photo/7451.png', enabled: true },
  { name: 'RECTÁNGULO', key: 'rectangulo', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR8e6zTrfz7dzrCuN_uh3uNaGWSNQq47AWriN-LMPDI5Q&s=10', enabled: true },
  { name: 'ESTRELLA', key: 'estrella', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSFOW63m8Pd0Zb9JetkKkRosEbqspPDoL6pOlTInOjkpA&s=10', enabled: true },
  { name: 'CORAZÓN', key: 'corazon', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS776-Jrv2p5dQ1WeB-YbsM31rFlx36pS-1bAzDX6OFAA&s=10', enabled: true },
  { name: 'ROMBO', key: 'rombo', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRWH3Zoqrbfv0qpd7hgSF0mVSRLvQ4L57Q_PachdRxM8g&s=10', enabled: true },
  { name: 'PRISMA', key: 'prisma', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTfhEZkzJdyTPuVwW5RcNPNsZm-4qzDk7A-MBPG5dOUsA&s=10', enabled: true },
  { name: 'ESFERA', key: 'esfera', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSI1PLDknBgl2YI7sVFwkq_5XAb3Ffkhd3zZXCPCVpc1Q&s=10', enabled: true },
  { name: 'PIRÁMIDE', key: 'piramide', image: 'https://cdn-icons-png.flaticon.com/512/6181/6181288.png', enabled: true },
  { name: 'CONO', key: 'cono', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS1vb9pejQO1AQLzGRjg3VuhghXP4yq1Qq0rQcC9bVAyA&s=10', enabled: true },
  { name: 'CILINDRO', key: 'cilindro', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTJLqEheNByJnDUcNSNGxOhBY0nzaxIMVknZGAWjrRHhg&s=10', enabled: true },
  { name: 'CUBO', key: 'cubo', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRMHuJ95XFUdxOaVkv5m00WAFiRgmb7v4IIn9mvdBfVfQ&s=10', enabled: true },
  { name: 'PENTÁGONO', key: 'pentagono', image: 'https://illustoon.com/photo/7421.png', enabled: true },
  { name: 'HEXÁGONO', key: 'hexagono', image: 'https://charatoon.com/photo/9238.png', enabled: true }
];

@Injectable({
  providedIn: 'root'
})
export class MatematicasConfigService {
  private defaultConfig: MathModuleConfig = {
    goalPerActivity: 10,
    maxSumOperand: 4,
    maxCountStars: 10,
    tabs: DEFAULT_TABS.map(t => ({ ...t })),
    videos: DEFAULT_VIDEOS.map(v => ({ ...v })),
    shapes: DEFAULT_SHAPES.map(s => ({ ...s }))
  };

  getConfig(): MathModuleConfig {
    try {
      const raw = localStorage.getItem(STORAGE_CONFIG_KEY);
      if (!raw) return this.cloneDefaultConfig();
      const parsed = JSON.parse(raw);
      return {
        ...this.cloneDefaultConfig(),
        ...parsed,
        tabs: Array.isArray(parsed.tabs) && parsed.tabs.length > 0 ? parsed.tabs : this.cloneDefaultConfig().tabs,
        videos: Array.isArray(parsed.videos) ? parsed.videos : this.cloneDefaultConfig().videos,
        shapes: Array.isArray(parsed.shapes) && parsed.shapes.length > 0 ? parsed.shapes : this.cloneDefaultConfig().shapes
      };
    } catch {
      return this.cloneDefaultConfig();
    }
  }

  saveConfig(config: MathModuleConfig): void {
    localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
  }

  resetConfig(): MathModuleConfig {
    const fresh = this.cloneDefaultConfig();
    this.saveConfig(fresh);
    return fresh;
  }

  private emptyProgress(): StudentProgressSnapshot {
    return {
      sumsScore: 0,
      subtractionsScore: 0,
      countScore: 0,
      shapesScore: 0,
      lastUpdated: 'Sin registros aún'
    };
  }

  private loadProgressMap(): ProgressByStudent {
    try {
      const raw = localStorage.getItem(STORAGE_PROGRESS_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as ProgressByStudent;
      }
      return {};
    } catch {
      return {};
    }
  }

  private saveProgressMap(map: ProgressByStudent): void {
    localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(map));
  }

  getAllStudentsProgress(): ProgressByStudent {
    return this.loadProgressMap();
  }

  getStudentProgress(studentId: string): StudentProgressSnapshot {
    if (!studentId) return this.emptyProgress();
    const map = this.loadProgressMap();
    const entry = map[studentId];
    return entry ? { ...this.emptyProgress(), ...entry } : this.emptyProgress();
  }

  saveStudentProgress(
    studentId: string,
    progress: Omit<StudentProgressSnapshot, 'lastUpdated'>
  ): void {
    if (!studentId) return;
    const map = this.loadProgressMap();
    map[studentId] = {
      ...progress,
      lastUpdated: new Date().toLocaleString('es-EC')
    };
    this.saveProgressMap(map);
  }

  clearStudentProgress(studentId?: string): void {
    if (!studentId) {
      localStorage.removeItem(STORAGE_PROGRESS_KEY);
      return;
    }
    const map = this.loadProgressMap();
    delete map[studentId];
    this.saveProgressMap(map);
  }

  private cloneDefaultConfig(): MathModuleConfig {
    return {
      ...this.defaultConfig,
      tabs: this.defaultConfig.tabs.map(t => ({ ...t })),
      videos: this.defaultConfig.videos.map(v => ({ ...v })),
      shapes: this.defaultConfig.shapes.map(s => ({ ...s }))
    };
  }
}
