import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { IonContent, IonIcon, IonSpinner } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { arrowBackOutline, chatbubbleOutline, star, starOutline } from 'ionicons/icons';

import { AuthService } from '../../../core/services/auth.service';
import { AvaliacaoRecebida, InstrutorService } from '../../../core/services/instrutor.service';
import { BottomNavComponent } from '../../../shared/components/bottom-nav/bottom-nav.component';

interface FaixaEstrelas {
  estrelas: number;
  qtd: number;
  pct: number;
}

@Component({
  selector: 'app-avaliacoes',
  templateUrl: './avaliacoes.page.html',
  styleUrls: ['./avaliacoes.page.scss'],
  standalone: true,
  imports: [CommonModule, IonContent, IonIcon, IonSpinner, BottomNavComponent]
})
export class AvaliacoesPage {
  private readonly auth = inject(AuthService);
  private readonly instrutorService = inject(InstrutorService);
  private readonly location = inject(Location);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly estrelas = [1, 2, 3, 4, 5];

  carregando = false;
  erro = '';
  media: number | null = null;
  total = 0;
  avaliacoes: AvaliacaoRecebida[] = [];
  faixas: FaixaEstrelas[] = [];
  filtro = 0; // 0 = todas

  constructor() {
    addIcons({ arrowBackOutline, chatbubbleOutline, star, starOutline });
  }

  get filtradas(): AvaliacaoRecebida[] {
    return this.filtro === 0 ? this.avaliacoes : this.avaliacoes.filter((a) => a.nota === this.filtro);
  }

  get mediaTexto(): string {
    return this.media === null ? '—' : this.media.toFixed(1).replace('.', ',');
  }

  ionViewWillEnter(): void {
    this.carregar();
  }

  carregar(): void {
    const id = Number(this.auth.usuario()?.id);
    if (!Number.isInteger(id) || id <= 0) {
      this.erro = 'Não foi possível identificar o instrutor. Entre novamente.';
      return;
    }

    this.carregando = true;
    this.erro = '';
    this.instrutorService.buscar(id).subscribe({
      next: (i) => {
        this.avaliacoes = i.avaliacoes ?? [];
        this.total = i.totalAvaliacoes ?? this.avaliacoes.length;
        this.media = i.notaMedia ?? null;
        this.faixas = [5, 4, 3, 2, 1].map((n) => {
          const qtd = this.avaliacoes.filter((a) => a.nota === n).length;
          return { estrelas: n, qtd, pct: this.total ? Math.round((qtd / this.total) * 100) : 0 };
        });
        this.carregando = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.erro = 'Não foi possível carregar as avaliações. Tente novamente.';
        this.carregando = false;
        this.cdr.detectChanges();
      }
    });
  }

  selecionarFiltro(n: number): void {
    this.filtro = this.filtro === n ? 0 : n;
  }

  formatarData(iso?: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('pt-BR');
  }

  voltar(): void {
    this.location.back();
  }
}
