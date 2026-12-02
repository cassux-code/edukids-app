import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Router } from '@angular/router';
import {
  MatematicasConfigService,
  MathModuleConfig,
  MathTabConfig,
  MathVideoResource,
  ProgressByStudent,
  StudentProgressSnapshot,
  TeacherShapeItem
} from '../../../services/matematicas-config.service';

export type DocenteVideoTopic = 'sums' | 'subtractions' | 'general' | 'count' | 'shapes';

@Component({
  selector: 'app-docente-matematicas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './docente-matematicas.component.html',
  styleUrls: ['./docente-matematicas.component.css']
})
export class DocenteMatematicasComponent implements OnInit {
  activeSection: 'planning' | 'videos' | 'shapes' | 'progress' = 'planning';

  config!: MathModuleConfig;
  progress!: StudentProgressSnapshot;
  progresosPorAlumno: ProgressByStudent = {};
  selectedStudentId: string = '';
  statusMessage: string = '';

  // Nuevo video de apoyo
  newVideoTitle: string = '';
  newVideoTopic: DocenteVideoTopic = 'sums';
  newVideoUrl: string = '';

  // Nueva figura
  newShapeName: string = '';
  newShapeImage: string = '';

  // Edición inline de videos
  editingVideoId: string | null = null;
  editingVideoDraft: {
    title: string;
    topic: DocenteVideoTopic;
    youtubeUrl: string;
  } = {
    title: '',
    topic: 'sums',
    youtubeUrl: ''
  };

  // Edición inline de pestañas
  editingTabId: string | null = null;
  editingTabDraft: {
    label: string;
    emoji: string;
    description: string;
  } = {
    label: '',
    emoji: '',
    description: ''
  };

  // Edición inline de figuras geométricas
  editingShapeKey: string | null = null;
  editingShapeDraft: {
    name: string;
    image: string;
  } = {
    name: '',
    image: ''
  };

  constructor(
    private router: Router,
    private sanitizer: DomSanitizer,
    private configService: MatematicasConfigService
  ) {}

  ngOnInit(): void {
    this.config = this.configService.getConfig();
    this.cargarProgresoDocente();
  }

  get studentIds(): string[] {
    return Object.keys(this.progresosPorAlumno);
  }

  private cargarProgresoDocente(preferStudentId?: string): void {
    this.progresosPorAlumno = this.configService.getAllStudentsProgress();
    const ids = this.studentIds;

    if (preferStudentId && ids.includes(preferStudentId)) {
      this.selectedStudentId = preferStudentId;
    } else if (!this.selectedStudentId || !ids.includes(this.selectedStudentId)) {
      this.selectedStudentId = ids[ids.length - 1] ?? '';
    }

    this.progress = this.configService.getStudentProgress(this.selectedStudentId);
  }

  seleccionarAlumnoProgreso(studentId: string): void {
    this.selectedStudentId = studentId;
    this.progress = this.configService.getStudentProgress(studentId);
    this.statusMessage = '';
  }

  onVolverInicio(): void {
    this.router.navigate(['/inicio']);
  }

  setSection(section: 'planning' | 'videos' | 'shapes' | 'progress'): void {
    this.activeSection = section;
    this.statusMessage = '';
    if (section === 'progress') {
      this.cargarProgresoDocente(this.selectedStudentId);
    }
  }

  toggleTab(tab: MathTabConfig): void {
    const enabledCount = this.config.tabs.filter(t => t.enabled).length;
    if (tab.enabled && enabledCount <= 1) {
      this.statusMessage = 'Debe mantenerse al menos una pestaña activa para el estudiante.';
      return;
    }
    tab.enabled = !tab.enabled;
    this.persist(`Pestaña "${tab.label}" ${tab.enabled ? 'habilitada' : 'ocultada'}.`);
  }

  eliminarPestana(index: number): void {
    const target = this.config.tabs[index];
    if (!target || target.topic !== 'custom') {
      this.statusMessage = 'Las pestañas base del currículo se pueden ocultar, pero no eliminar.';
      return;
    }
    this.config.tabs.splice(index, 1);
    this.persist(`Pestaña "${target.label}" eliminada.`);
  }

  guardarParametros(): void {
    this.config.goalPerActivity = Math.max(1, Math.min(30, Number(this.config.goalPerActivity) || 10));
    this.config.maxSumOperand = Math.max(2, Math.min(10, Number(this.config.maxSumOperand) || 4));
    this.config.maxCountStars = Math.max(5, Math.min(20, Number(this.config.maxCountStars) || 10));
    this.persist('Parámetros de clase guardados.');
  }

  restaurarPorDefecto(): void {
    this.config = this.configService.resetConfig();
    this.statusMessage = 'Configuración restablecida a los valores iniciales.';
  }

  agregarVideo(): void {
    const title = this.newVideoTitle.trim();
    const url = this.newVideoUrl.trim();
    if (!title || !url) {
      this.statusMessage = 'Completa el título y el enlace de YouTube del video.';
      return;
    }

    this.config.videos.push({
      id: 'vid-' + Date.now(),
      title,
      topic: this.newVideoTopic as MathVideoResource['topic'],
      youtubeUrl: url,
      enabled: true
    });

    this.newVideoTitle = '';
    this.newVideoUrl = '';
    this.persist(`Video "${title}" agregado al recurso docente.`);
  }

  toggleVideo(video: MathVideoResource): void {
    video.enabled = !video.enabled;
    this.persist(`Video "${video.title}" ${video.enabled ? 'visible para alumnos' : 'oculto'}.`);
  }

  eliminarVideo(index: number): void {
    const removed = this.config.videos[index];
    this.config.videos.splice(index, 1);
    this.persist(`Video "${removed.title}" eliminado.`);
  }

  getSafeEmbedUrl(url: string): SafeResourceUrl | null {
    const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/);
    if (!match) return null;
    const embedUrl = `https://www.youtube.com/embed/${match[1]}`;
    return this.sanitizer.bypassSecurityTrustResourceUrl(embedUrl);
  }

  iniciarEdicionVideo(video: MathVideoResource): void {
    this.editingVideoId = video.id;
    this.editingVideoDraft = {
      title: video.title,
      topic: (video.topic as DocenteVideoTopic) || 'sums',
      youtubeUrl: video.youtubeUrl
    };
    this.statusMessage = '';
  }

  guardarEdicionVideo(video: MathVideoResource): void {
    const cleanTitle = this.editingVideoDraft.title.trim();
    const cleanUrl = this.editingVideoDraft.youtubeUrl.trim();

    if (!cleanTitle || !cleanUrl) {
      this.statusMessage = 'El título y el enlace de YouTube no pueden quedar vacíos.';
      return;
    }

    video.title = cleanTitle;
    video.topic = this.editingVideoDraft.topic as MathVideoResource['topic'];
    video.youtubeUrl = cleanUrl;

    this.editingVideoId = null;
    this.persist(`Video "${cleanTitle}" actualizado.`);
  }

  cancelarEdicionVideo(): void {
    this.editingVideoId = null;
    this.statusMessage = '';
  }

  toggleShape(shape: TeacherShapeItem): void {
    const enabledCount = this.config.shapes.filter(s => s.enabled).length;
    if (shape.enabled && enabledCount <= 3) {
      this.statusMessage = 'Mantén al menos 3 figuras activas.';
      return;
    }
    shape.enabled = !shape.enabled;
    this.persist(`Figura "${shape.name}" ${shape.enabled ? 'habilitada' : 'oculta'}.`);
  }

  agregarFigura(): void {
    const cleanName = this.newShapeName.trim().toUpperCase();
    const cleanUrl = this.newShapeImage.trim();
    if (!cleanName || !cleanUrl) {
      this.statusMessage = 'Ingresa el nombre y la URL de imagen de la figura.';
      return;
    }

    const key = cleanName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_');

    this.config.shapes.push({
      name: cleanName,
      key,
      image: cleanUrl,
      enabled: true
    });

    this.newShapeName = '';
    this.newShapeImage = '';
    this.persist(`Figura "${cleanName}" añadida.`);
  }

  eliminarFigura(index: number): void {
    if (this.config.shapes.length <= 3) {
      this.statusMessage = 'Debe quedar al menos 3 figuras en el catálogo.';
      return;
    }
    const removed = this.config.shapes[index];
    this.config.shapes.splice(index, 1);
    this.persist(`Figura "${removed.name}" eliminada.`);
  }

  reiniciarProgresoEstudiante(studentId?: string): void {
    const targetId = studentId || this.selectedStudentId || undefined;
    this.configService.clearStudentProgress(targetId);
    this.cargarProgresoDocente(targetId);
    this.statusMessage = targetId
      ? `Registro de avance reiniciado para "${targetId}".`
      : 'Registro de avance de estudiantes reiniciado.';
  }

  getPercentage(score: number): number {
    if (!this.config.goalPerActivity) return 0;
    return Math.min(100, Math.round((score / this.config.goalPerActivity) * 100));
  }

  private persist(msg: string): void {
    this.configService.saveConfig(this.config);
    this.statusMessage = msg;
  }

  iniciarEdicionPestana(tab: MathTabConfig): void {
    this.editingTabId = tab.id;
    this.editingTabDraft = {
      label: tab.label,
      emoji: tab.emoji,
      description: tab.description
    };
    this.statusMessage = '';
  }

  guardarEdicionPestana(tab: MathTabConfig): void {
    const cleanLabel = this.editingTabDraft.label.trim();
    const cleanEmoji = this.editingTabDraft.emoji.trim() || '📌';
    const cleanDesc = this.editingTabDraft.description.trim();

    if (!cleanLabel) {
      this.statusMessage = 'El nombre de la pestaña no puede quedar vacío.';
      return;
    }

    tab.label = cleanLabel;
    tab.emoji = cleanEmoji;
    tab.description = cleanDesc;

    this.editingTabId = null;
    this.persist(`Pestaña "${cleanLabel}" actualizada.`);
  }

  cancelarEdicionPestana(): void {
    this.editingTabId = null;
    this.statusMessage = '';
  }

  iniciarEdicionFigura(shape: TeacherShapeItem): void {
    this.editingShapeKey = shape.key;
    this.editingShapeDraft = {
      name: shape.name,
      image: shape.image
    };
    this.statusMessage = '';
  }

  guardarEdicionFigura(shape: TeacherShapeItem): void {
    const cleanName = this.editingShapeDraft.name.trim().toUpperCase();
    const cleanImage = this.editingShapeDraft.image.trim();

    if (!cleanName || !cleanImage) {
      this.statusMessage = 'El nombre y la URL de imagen de la figura no pueden quedar vacíos.';
      return;
    }

    shape.name = cleanName;
    shape.image = cleanImage;

    this.editingShapeKey = null;
    this.persist(`Figura "${cleanName}" actualizada.`);
  }

  cancelarEdicionFigura(): void {
    this.editingShapeKey = null;
    this.statusMessage = '';
  }
}
