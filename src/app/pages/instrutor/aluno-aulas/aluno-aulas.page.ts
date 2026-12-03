import { Component, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonIcon,
  IonSpinner,
  IonCard,
  IonCardContent,
  IonBadge
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  arrowBackOutline,
  calendarOutline,
  timeOutline,
  locationOutline,
  documentTextOutline,
  calendarClearOutline
} from 'ionicons/icons';

import { AuthService } from '../../../core/services/auth.service';
import { AulaService } from '../../../core/services/aula.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-aluno-aulas',
  templateUrl: './aluno-aulas.page.html',
  styleUrls: ['./aluno-aulas.page.scss'],
  standalone: true,
  imports: [CommonModule, IonContent, IonHeader, IonToolbar, IonIcon, IonSpinner, IonCard, IonCardContent, IonBadge]
})
export class AlunoAulasPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly aulaService = inject(AulaService);
  private readonly toastService = inject(ToastService);
  private readonly location = inject(Location);
  private readonly cdr = inject(ChangeDetectorRef);

  alunoId: number | null = null;
  alunoNome = 'Aluno';
  aulas: any[] = [];
  carregando = false;

  constructor() {
    addIcons({
      arrowBackOutline,
      calendarOutline,
      timeOutline,
      locationOutline,
      documentTextOutline,
      calendarClearOutline
    });

    const nav = this.router.getCurrentNavigation();
    if (nav?.extras?.state) {
      this.alunoNome = nav.extras.state['alunoNome'] || 'Aluno';
    }
  }

  ionViewWillEnter(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.alunoId = Number.isInteger(id) && id > 0 ? id : null;
    if (this.alunoId) this.carregarAulasDoAluno();
  }

  carregarAulasDoAluno(): void {
    const instrutorId = Number(this.auth.usuario()?.id);
    if (!this.alunoId || !Number.isInteger(instrutorId) || instrutorId <= 0) return;

    this.carregando = true;
    this.cdr.detectChanges();

    this.aulaService.historicoInstrutor(instrutorId).subscribe({
      next: (lista) => {
        const doAluno = (lista || []).filter((a) => a.alunoId === this.alunoId);
        if (doAluno[0]?.alunoNome) this.alunoNome = doAluno[0].alunoNome;
        this.aulas = doAluno
          .map((a) => ({
            dataAula: a.dataAula,
            horaInicio: a.horaInicio,
            local: a.localEncontro,
            observacoes: a.observacoes,
            status: a.status
          }))
          .sort((x, y) => `${y.dataAula}${y.horaInicio}`.localeCompare(`${x.dataAula}${x.horaInicio}`));
        this.carregando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Erro ao carregar histórico de aulas:', err);
        void this.toastService.mostrar('Erro ao buscar as aulas do aluno.', 'erro');
        this.carregando = false;
        this.cdr.detectChanges();
      }
    });
  }

  getStatusColor(status: string): string {
    switch (status?.toUpperCase()) {
      case 'CONCLUIDA':
        return 'success';
      case 'AGENDADA':
        return 'primary';
      case 'CANCELADA':
        return 'danger';
      case 'FALTA_ALUNO':
        return 'warning';
      default:
        return 'medium';
    }
  }

  voltar(): void {
    this.location.back();
  }
}
