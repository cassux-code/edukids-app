import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import {
  MatematicasConfigService,
  MathModuleConfig,
  MathTabConfig,
  MathVideoResource,
  TeacherShapeItem
} from '../../../services/matematicas-config.service';

@Component({
  selector: 'app-estudiante-matematicas',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './estudiante-matematicas.component.html',
  styleUrls: ['./estudiante-matematicas.component.css']
})
export class EstudianteMatematicasComponent implements OnInit {
  config!: MathModuleConfig;
  activeTab: string = 'sums';
  activeVideos: MathVideoResource[] = [];

  constructor(
    private router: Router,
    private sanitizer: DomSanitizer,
    private authService: AuthService,
    @Inject(MatematicasConfigService) private configService: MatematicasConfigService
  ) {}

  private getStudentId(): string {
    return this.authService.idUsuario() || this.authService.nombreUsuario() || 'invitado';
  }

  ngOnInit(): void {
    this.config = this.configService.getConfig();

    const savedProgress = this.configService.getStudentProgress(this.getStudentId());
    this.sumsScore = Math.min(savedProgress.sumsScore || 0, this.config.goalPerActivity);
    this.subtractionsScore = Math.min(savedProgress.subtractionsScore || 0, this.config.goalPerActivity);
    this.countScore = Math.min(savedProgress.countScore || 0, this.config.goalPerActivity);
    this.shapesScore = Math.min(savedProgress.shapesScore || 0, this.config.goalPerActivity);

    this.sumsCompleted = this.sumsScore >= this.config.goalPerActivity;
    this.subtractionsCompleted = this.subtractionsScore >= this.config.goalPerActivity;
    this.countCompleted = this.countScore >= this.config.goalPerActivity;
    this.shapesCompleted = this.shapesScore >= this.config.goalPerActivity;

    const enabledShapes = this.config.shapes.filter(s => s.enabled);
    this.shapesList = enabledShapes.length > 0 ? enabledShapes : this.config.shapes;

    this.activeVideos = (this.config.videos || []).filter(v => v.enabled);

    const firstEnabledTab = this.enabledTabs.find(t => t.id === 'videos') || this.enabledTabs[0];
    if (firstEnabledTab) {
      this.activeTab = firstEnabledTab.id;
    }

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    this.generateSumsGame(false);
    this.generateSubtractionsGame(false);
    this.generateCountingGame(false);
    this.generateShapesGame(false);

    this.announceCurrentTab();
  }

  get enabledTabs(): MathTabConfig[] {
    const priorityOrder: Record<string, number> = {
      videos: 1,
      count: 2,
      sums: 3,
      subtractions: 4,
      shapes: 5
    };

    return (this.config?.tabs || [])
      .filter(t => t.enabled)
      .sort((a, b) => {
        const rankA = priorityOrder[a.id] ?? 99;
        const rankB = priorityOrder[b.id] ?? 99;
        return rankA - rankB;
      });
  }

  get activeTabConfig(): MathTabConfig | undefined {
    return this.config?.tabs?.find(t => t.id === this.activeTab);
  }

  onVolverMenu(): void {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.router.navigate(['/inicio']);
  }

  switchTab(tabId: string): void {
    const target = this.config.tabs.find(t => t.id === tabId && t.enabled);
    if (!target) return;

    this.activeTab = target.id;

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    if (this.activeTab === 'sums' && this.sumChoices.length === 0 && !this.sumsCompleted) {
      this.generateSumsGame(false);
    } else if (this.activeTab === 'subtractions' && this.subChoices.length === 0 && !this.subtractionsCompleted) {
      this.generateSubtractionsGame(false);
    } else if (this.activeTab === 'count' && this.countingChoices.length === 0 && !this.countCompleted) {
      this.generateCountingGame(false);
    } else if (this.activeTab === 'shapes' && this.shapesChoices.length === 0 && !this.shapesCompleted) {
      this.generateShapesGame(false);
    }

    this.announceCurrentTab();
  }

  getScoreForTab(tabId: string): number {
    if (tabId === 'sums') return this.sumsScore;
    if (tabId === 'subtractions') return this.subtractionsScore;
    if (tabId === 'count') return this.countScore;
    if (tabId === 'shapes') return this.shapesScore;
    return 0;
  }

  isScoredTab(tabId: string): boolean {
    return ['sums', 'subtractions', 'count', 'shapes'].includes(tabId);
  }

  getSafeEmbedUrl(url: string): SafeResourceUrl | null {
    const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/);
    if (!match) return null;
    return this.sanitizer.bypassSecurityTrustResourceUrl(`https://www.youtube.com/embed/${match[1]}`);
  }

  private announceCurrentTab(): void {
    if (this.activeTab === 'videos') {
      this.speak('Aquí tienes videos educativos para aprender.');
      return;
    }

    if (this.activeTab === 'sums') {
      if (this.sumsCompleted) {
        this.speak('¡Reto de sumas superado! Puedes jugar de nuevo.');
      } else {
        this.speak(`¿Cuánto es ${this.numA} más ${this.numB} manzanas?`);
      }
      return;
    }

    if (this.activeTab === 'subtractions') {
      if (this.subtractionsCompleted) {
        this.speak('¡Reto de restas superado! Puedes jugar de nuevo.');
      } else {
        this.speak(`Tenías ${this.subTotal} peras y quitaste ${this.subRemove}. ¿Cuántas peras quedan?`);
      }
      return;
    }

    if (this.activeTab === 'count') {
      if (this.countCompleted) {
        this.speak('¡Reto de conteo superado! Puedes jugar de nuevo.');
      } else {
        this.speak('¿Cuántas estrellas hay? Cuenta con cuidado.');
      }
      return;
    }

    if (this.activeTab === 'shapes') {
      if (this.shapesCompleted) {
        this.speak('¡Reto de formas geométricas superado! Puedes jugar de nuevo.');
      } else if (this.targetShape) {
        this.speak(`Busca y toca: ${this.targetShape.name}`);
      }
      return;
    }

    if (this.activeTabConfig) {
      this.speak(`Actividad de ${this.activeTabConfig.label}.`);
    }
  }

  speak(text: string): void {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'es-ES';
      utterance.rate = 0.95;
      utterance.pitch = 1.2;
      window.speechSynthesis.speak(utterance);
    }
  }

  private syncProgressWithTeacher(): void {
    this.configService.saveStudentProgress(this.getStudentId(), {
      sumsScore: this.sumsScore,
      subtractionsScore: this.subtractionsScore,
      countScore: this.countScore,
      shapesScore: this.shapesScore
    });
  }

  // ==========================================
  // 🍎 SECCIÓN 1: SUMAS CON MANZANAS
  // ==========================================
  sumsScore: number = 0;
  numA: number = 2;
  numB: number = 1;
  sumAnswer: number = 3;
  applesGroupA: number[] = [];
  applesGroupB: number[] = [];
  sumChoices: number[] = [];
  sumFeedback: string = '';
  sumsCompleted: boolean = false;

  generateSumsGame(shouldSpeak: boolean = true): void {
    const goal = this.config.goalPerActivity;
    const maxOp = this.config.maxSumOperand;

    if (this.sumsScore >= goal) return;

    this.numA = Math.floor(Math.random() * maxOp) + 1;
    this.numB = Math.floor(Math.random() * maxOp) + 1;
    this.sumAnswer = this.numA + this.numB;

    this.applesGroupA = Array(this.numA).fill(0);
    this.applesGroupB = Array(this.numB).fill(0);
    this.sumFeedback = '';

    const opts = new Set<number>();
    opts.add(this.sumAnswer);
    while (opts.size < 3) {
      const val = Math.floor(Math.random() * (maxOp * 2)) + 1;
      opts.add(val);
    }
    this.sumChoices = Array.from(opts).sort(() => Math.random() - 0.5);

    if (shouldSpeak && this.activeTab === 'sums') {
      this.speak(`¿Cuánto es ${this.numA} más ${this.numB} manzanas?`);
    }
  }

  checkSum(num: number): void {
    if (this.sumsCompleted) return;
    const goal = this.config.goalPerActivity;

    if (num === this.sumAnswer) {
      this.sumsScore++;
      this.syncProgressWithTeacher();

      if (this.sumsScore >= goal) {
        this.sumsCompleted = true;
        this.speak('¡Excelente! Has completado todas las sumas.');
      } else {
        this.generateSumsGame(false);
        const palabraAcierto = this.sumsScore === 1 ? 'acierto' : 'aciertos';
        this.speak(`¡Muy bien! Llevas ${this.sumsScore} ${palabraAcierto}. ¿Cuánto es ${this.numA} más ${this.numB} manzanas?`);
      }
    } else {
      this.speak(`Inténtalo otra vez. ¿Cuánto es ${this.numA} más ${this.numB} manzanas?`);
    }
  }

  // ==========================================
  // 🍐 SECCIÓN 2: RESTA CON PERAS
  // ==========================================
  subtractionsScore: number = 0;
  subTotal: number = 4;
  subRemove: number = 1;
  subAnswer: number = 3;
  pearsArray: { removed: boolean }[] = [];
  subChoices: number[] = [];
  subFeedback: string = '';
  subtractionsCompleted: boolean = false;

  generateSubtractionsGame(shouldSpeak: boolean = true): void {
    const goal = this.config.goalPerActivity;
    const maxOp = Math.max(2, this.config.maxSumOperand);

    if (this.subtractionsScore >= goal) return;

    this.subTotal = Math.floor(Math.random() * maxOp) + 2;
    this.subRemove = Math.floor(Math.random() * (this.subTotal - 1)) + 1;
    this.subAnswer = this.subTotal - this.subRemove;

    this.pearsArray = Array.from({ length: this.subTotal }, (_, idx) => ({
      removed: idx >= this.subAnswer
    }));
    this.subFeedback = '';

    const opts = new Set<number>();
    opts.add(this.subAnswer);
    while (opts.size < 3) {
      const val = Math.floor(Math.random() * (this.subTotal + 1));
      opts.add(val);
    }
    this.subChoices = Array.from(opts).sort(() => Math.random() - 0.5);

    if (shouldSpeak && this.activeTab === 'subtractions') {
      this.speak(`Si tienes ${this.subTotal} peras y quitas ${this.subRemove}, ¿cuántas peras quedan?`);
    }
  }

  checkSubtraction(num: number): void {
    if (this.subtractionsCompleted) return;
    const goal = this.config.goalPerActivity;

    if (num === this.subAnswer) {
      this.subtractionsScore++;
      this.syncProgressWithTeacher();

      if (this.subtractionsScore >= goal) {
        this.subtractionsCompleted = true;
        this.speak('¡Fantástico! Has completado todas las restas con peras.');
      } else {
        this.generateSubtractionsGame(false);
        const palabraAcierto = this.subtractionsScore === 1 ? 'acierto' : 'aciertos';
        this.speak(`¡Muy bien! Llevas ${this.subtractionsScore} ${palabraAcierto}. Si tienes ${this.subTotal} peras y quitas ${this.subRemove}, ¿cuántas peras quedan?`);
      }
    } else {
      this.speak(`Inténtalo otra vez. Cuenta solo las peras que no están tachadas.`);
    }
  }

  // ==========================================
  // ⭐ SECCIÓN 3: CONTEO DE ESTRELLAS
  // ==========================================
  countScore: number = 0;
  targetCount: number = 5;
  starsArray: number[] = [];
  countingChoices: number[] = [];
  countingFeedback: string = '';
  countCompleted: boolean = false;

  generateCountingGame(shouldSpeak: boolean = true): void {
    const goal = this.config.goalPerActivity;
    const maxStars = Math.max(5, this.config.maxCountStars);

    if (this.countScore >= goal) return;

    const minStars = 2;
    this.targetCount = Math.floor(Math.random() * (maxStars - minStars + 1)) + minStars;
    this.starsArray = Array(this.targetCount).fill(0);
    this.countingFeedback = '';

    const opts = new Set<number>();
    opts.add(this.targetCount);
    while (opts.size < 3) {
      const val = this.targetCount + (Math.floor(Math.random() * 5) - 2);
      if (val > 0 && val <= maxStars + 2 && val !== this.targetCount) {
        opts.add(val);
      }
    }
    this.countingChoices = Array.from(opts).sort(() => Math.random() - 0.5);

    if (shouldSpeak && this.activeTab === 'count') {
      this.speak(`¿Cuántas estrellas hay? ¡Cuenta con cuidado!`);
    }
  }

  checkCounting(num: number): void {
    if (this.countCompleted) return;
    const goal = this.config.goalPerActivity;

    if (num === this.targetCount) {
      this.countScore++;
      this.syncProgressWithTeacher();

      if (this.countScore >= goal) {
        this.countCompleted = true;
        this.speak('¡Felicidades! Has completado el juego de conteo.');
      } else {
        this.generateCountingGame(false);
        const palabraAcierto = this.countScore === 1 ? 'acierto' : 'aciertos';
        this.speak(`¡Muy bien! Llevas ${this.countScore} ${palabraAcierto}. ¿Cuántas estrellas hay ahora?`);
      }
    } else {
      this.speak(`Inténtalo de nuevo. ¡Cuenta con cuidado! ¿Cuántas estrellas hay?`);
    }
  }

  // ==========================================
  // 🔴 SECCIÓN 4: FORMAS GEOMÉTRICAS
  // ==========================================
  shapesScore: number = 0;
  shapesList: TeacherShapeItem[] = [];
  targetShape!: TeacherShapeItem;
  shapesChoices: TeacherShapeItem[] = [];
  shapesFeedback: string = '';
  shapesCompleted: boolean = false;

  generateShapesGame(shouldSpeak: boolean = true): void {
    const goal = this.config.goalPerActivity;
    if (this.shapesScore >= goal || this.shapesList.length === 0) return;

    const randomIndex = Math.floor(Math.random() * this.shapesList.length);
    this.targetShape = this.shapesList[randomIndex];
    this.shapesChoices = [...this.shapesList].sort(() => Math.random() - 0.5);
    this.shapesFeedback = '';

    if (shouldSpeak && this.activeTab === 'shapes') {
      this.speak(`Toca el ${this.targetShape.name}`);
    }
  }

  checkShape(selectedKey: string): void {
    if (this.shapesCompleted || !this.targetShape) return;
    const goal = this.config.goalPerActivity;

    if (selectedKey === this.targetShape.key) {
      this.shapesScore++;
      this.syncProgressWithTeacher();

      if (this.shapesScore >= goal) {
        this.shapesCompleted = true;
        this.speak('¡Increíble! Has dominado las formas geométricas.');
      } else {
        this.generateShapesGame(false);
        const palabraAcierto = this.shapesScore === 1 ? 'acierto' : 'aciertos';
        this.speak(`¡Correcto! Llevas ${this.shapesScore} ${palabraAcierto}. Ahora, toca el ${this.targetShape.name}`);
      }
    } else {
      this.speak(`Esa no es la forma. ¡Inténtalo otra vez! Toca el ${this.targetShape.name}`);
    }
  }

  // ==========================================
  // 🔄 REINICIO DE SECCIONES
  // ==========================================
  reiniciarSeccion(tipo: 'sums' | 'subtractions' | 'count' | 'shapes'): void {
    if (tipo === 'sums') {
      this.sumsScore = 0;
      this.sumsCompleted = false;
      this.generateSumsGame(true);
    } else if (tipo === 'subtractions') {
      this.subtractionsScore = 0;
      this.subtractionsCompleted = false;
      this.generateSubtractionsGame(true);
    } else if (tipo === 'count') {
      this.countScore = 0;
      this.countCompleted = false;
      this.generateCountingGame(true);
    } else if (tipo === 'shapes') {
      this.shapesScore = 0;
      this.shapesCompleted = false;
      this.generateShapesGame(true);
    }
    this.syncProgressWithTeacher();
  }
}
