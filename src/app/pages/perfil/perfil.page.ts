import { Component, ElementRef, ViewChild, computed, inject, signal, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent,
  IonIcon,
  IonToggle,
  IonModal,
  IonTextarea,
  IonSpinner,
  AlertController,
  ActionSheetController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  arrowBackOutline,
  cameraOutline,
  imageOutline,
  star,
  mailOutline,
  calendarOutline,
  carSportOutline,
  walletOutline,
  timeOutline,
  notificationsOutline,
  lockClosedOutline,
  shieldCheckmarkOutline,
  moonOutline,
  textOutline,
  globeOutline,
  logOutOutline,
  chevronForwardOutline,
  personOutline,
  checkmarkCircleOutline,
  closeOutline,
  createOutline,
  documentTextOutline,
  attachOutline,
  informationCircleOutline,
  statsChartOutline,
  cardOutline,
  ribbonOutline,
  warningOutline,
  alertCircleOutline,
  refreshOutline,
  saveOutline,
  eyeOutline
} from 'ionicons/icons';

import { AuthService } from '../../core/services/auth.service';
import { SettingsService, FontSize, Language } from '../../core/services/settings.service';
import { ToastService } from '../../core/services/toast.service';
import { InstrutorService } from '../../core/services/instrutor.service';
import { OcrService } from '../../core/services/ocr.service';
import { DocumentoParserService } from '../../core/services/documento-parser.service';
import { BottomNavComponent } from '../../shared/components/bottom-nav/bottom-nav.component';
import { environment } from '../../../environments/environment';
import { ResultadoOcr, TipoDocumentoOcr } from '../../core/models/documento.model';

interface UsuarioPerfil {
  id?: number | string;
  perfil?: 'aluno' | 'instrutor';
  nome?: string;
  email?: string;
  telefone?: string;
  foto?: string;
  fotoUrl?: string;
  nota?: number;
  cnh?: string;
  credencial?: string;
  veiculoModelo?: string;
  veiculo?: string;
  veiculoPlaca?: string;
  veiculoAno?: number | string;
  valorHora?: number | null;
  categoria?: string;
  categoriasLecionadas?: string[];
  categorias?: string[];
  saldoAulas?: number;
  mostrarTelefone?: boolean;
  cep?: string;
  logradouro?: string;
  bairro?: string;
  cidade?: string;
  numero?: string;
  complemento?: string;
  biografia?: string;
}

interface EditForm {
  nome: string;
  email: string;
  telefone: string;
  cnh: string;
  credencial: string;
  veiculoModelo: string;
  veiculoPlaca: string;
  veiculoAno: number | string;
  valorHora: number | string | null;
  cep: string;
  logradouro: string;
  bairro: string;
  cidade: string;
  numero: string;
  complemento: string;
  biografia: string;
}

type ChaveDocumentoDetran = 'cnh' | 'credencial' | 'certidao';

interface DocumentoDetranItem {
  chave: ChaveDocumentoDetran;
  titulo: string;
  descricao: string;
  icone: string;
  arquivoNome: string;
  enviado: boolean;
  url?: string; 
}

const MAPA_TIPO_OCR: Record<ChaveDocumentoDetran, TipoDocumentoOcr> = {
  cnh: 'CNH',
  credencial: 'CREDENCIAL',
  certidao: 'CERTIDAO',
};

@Component({
  selector: 'app-perfil',
  templateUrl: './perfil.page.html',
  styleUrls: ['./perfil.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonIcon,
    IonToggle,
    IonModal,
    IonTextarea,
    IonSpinner,
    BottomNavComponent
  ]
})
export class PerfilPage {
  readonly authService = inject(AuthService);
  readonly settingsService = inject(SettingsService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly alertCtrl = inject(AlertController);
  private readonly actionSheetCtrl = inject(ActionSheetController);
  private readonly instrutorService = inject(InstrutorService);
  private readonly ocrService = inject(OcrService);
  private readonly parserService = inject(DocumentoParserService);
  
  private readonly cdr = inject(ChangeDetectorRef);

  @ViewChild('fileInput') fileInput?: ElementRef<HTMLInputElement>;
  @ViewChild('docInput') docInput?: ElementRef<HTMLInputElement>;

  readonly t = (chave: string): string => this.settingsService.t(chave);

  readonly u = computed(() => {
    const bruto = this.authService.usuario() as Record<string, unknown> | null;
    if (!bruto) return null;
    const { senha: _senha, ...limpo } = bruto;
    return limpo as unknown as UsuarioPerfil;
  });
  readonly isInstrutor = computed(() => this.u()?.perfil === 'instrutor');

  readonly nome = computed(() => this.u()?.nome || this.t('usuarioPadrao'));

  readonly fotoUrl = computed(() => {
    const raw = this.u()?.fotoUrl || this.u()?.foto || '';
    if (!raw) return '';
    if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('data:')) {
      return raw;
    }
    const baseUrl = environment.apiUrl.replace(/\/api\/?$/, '');
    return raw.startsWith('/') ? `${baseUrl}${raw}` : `${baseUrl}/${raw}`;
  });

  readonly temFoto = computed(() => !!this.fotoUrl());

  readonly notaUsuario = computed(() => this.u()?.nota ?? 5.0);

  readonly biografia = computed(() => this.u()?.biografia || '');

  abaAtiva: 'conta' | 'agendamentos' | 'estatisticas' = 'conta';
  documentoEmSelecao: ChaveDocumentoDetran | null = null;
  
  carregandoDocs = true;

  documentosObrigatorios: DocumentoDetranItem[] = [
    {
      chave: 'cnh',
      titulo: 'CNH',
      descricao: 'Carteira Nacional de Habilitação',
      icone: 'card-outline',
      arquivoNome: '',
      enviado: false
    },
    {
      chave: 'credencial',
      titulo: 'Credencial',
      descricao: 'Credencial de Instrutor',
      icone: 'ribbon-outline',
      arquivoNome: '',
      enviado: false
    },
    {
      chave: 'certidao',
      titulo: 'Certidão',
      descricao: 'Certidão Negativa do DETRAN-PE',
      icone: 'document-text-outline',
      arquivoNome: '',
      enviado: false
    }
  ];

  get statusConta(): 'PENDENTE' | 'EM_ANALISE' | 'ATIVO' {
    const enviados = this.documentosObrigatorios.filter(d => d.enviado).length;
    if (enviados === 0) return 'PENDENTE';
    if (enviados < this.documentosObrigatorios.length) return 'PENDENTE';
    return 'EM_ANALISE';
  }

  get tituloStatusConta(): string {
    if (this.statusConta === 'ATIVO') return 'Cadastro Ativo';
    if (this.statusConta === 'EM_ANALISE') return 'Documentação em Análise';
    return 'Cadastro Pendente';
  }

  get descricaoStatusConta(): string {
    const enviados = this.documentosObrigatorios.filter(d => d.enviado).length;
    if (this.statusConta === 'ATIVO') {
      return 'Sua documentação do DETRAN-PE foi aprovada e seu perfil está ativo para aulas.';
    }
    if (this.statusConta === 'EM_ANALISE') {
      return 'Todos os 3 documentos foram anexados e aguardam validação da equipe.';
    }
    return `Envie os documentos abaixo para ativar seu perfil e começar a ministrar aulas (${enviados}/3 enviados).`;
  }

  isModalEdicaoAberto = false;
  carregandoSalvar = false;

  editForm: EditForm = this.formVazio();

  readonly modalOcrAberto = signal(false);
  readonly processandoOcr = signal(false);
  readonly progressoOcr = signal(0);
  readonly resultadoOcr = signal<ResultadoOcr | null>(null);
  readonly erroOcr = signal('');
  readonly salvandoDocumento = signal(false);

  readonly modalVisualizarAberto = signal(false);
  readonly imagemVisualizando = signal<string | null>(null);

  private arquivoDocumentoAtual: File | null = null;
  private _chaveModal: ChaveDocumentoDetran | null = null;

  numeroDocumentoEditavel = '';
  camposDocumentoEditaveis: Record<string, string> = {};

  constructor() {
    addIcons({
      arrowBackOutline,
      cameraOutline,
      imageOutline,
      star,
      mailOutline,
      calendarOutline,
      carSportOutline,
      walletOutline,
      timeOutline,
      notificationsOutline,
      lockClosedOutline,
      shieldCheckmarkOutline,
      moonOutline,
      textOutline,
      globeOutline,
      logOutOutline,
      chevronForwardOutline,
      personOutline,
      checkmarkCircleOutline,
      closeOutline,
      createOutline,
      documentTextOutline,
      attachOutline,
      informationCircleOutline,
      statsChartOutline,
      cardOutline,
      ribbonOutline,
      warningOutline,
      alertCircleOutline,
      refreshOutline,
      saveOutline,
      eyeOutline
    });
  }

  ionViewWillEnter(): void {
    this.authService.buscarDoBanco().subscribe({
      error: () => {}
    });

    this.carregarDocumentosDoBanco();
  }

  async carregarDocumentosDoBanco() {
    if (!this.isInstrutor()) {
      this.carregandoDocs = false;
      return;
    }

    const id = this.instrutorId();
    if (!id) {
      this.carregandoDocs = false;
      return;
    }

    this.carregandoDocs = true;

    try {
      const docsApi = await this.instrutorService.listarDocumentos(id).toPromise();
      const u = this.u();
      
      this.documentosObrigatorios = this.documentosObrigatorios.map(doc => {
        const apiEncontrado = docsApi?.find((d: any) => d.tipo === MAPA_TIPO_OCR[doc.chave]);
        const temNoBanco = apiEncontrado !== undefined;
        
        const temNoUsuario = 
          (doc.chave === 'cnh' && !!u?.cnh) || 
          (doc.chave === 'credencial' && !!u?.credencial);

        const estaEnviado = temNoBanco || temNoUsuario;

        return { 
          ...doc, 
          enviado: estaEnviado,
          arquivoNome: apiEncontrado ? apiEncontrado.nomeArquivo : doc.arquivoNome,
          url: apiEncontrado ? (apiEncontrado as any).url : undefined 
        };
      });

    } catch {
      // Se der erro na API, tenta pelo menos usar os dados do usuário
      const u = this.u();
      this.documentosObrigatorios = this.documentosObrigatorios.map(doc => {
        if (doc.chave === 'cnh' && u?.cnh) return { ...doc, enviado: true };
        if (doc.chave === 'credencial' && u?.credencial) return { ...doc, enviado: true };
        return doc;
      });
    } finally {
      this.carregandoDocs = false;
      this.cdr.detectChanges(); // Força a tela a atualizar assim que a API responde
    }
  }

  selecionarAba(aba: 'conta' | 'agendamentos' | 'estatisticas'): void {
    this.abaAtiva = aba;
  }

  selecionarDocumento(chave: ChaveDocumentoDetran): void {
    const doc = this.documentosObrigatorios.find(d => d.chave === chave);
    
    // Se já foi enviado, abre a visualização (se você tiver o modal no HTML)
    if (doc?.enviado && this.modalVisualizarAberto) {
      this.imagemVisualizando.set(doc.url || this.fotoUrl() || 'https://via.placeholder.com/400x300?text=Documento+Enviado');
      this.modalVisualizarAberto.set(true);
      return;
    }

    // Se não, abre o seletor de arquivo
    this.documentoEmSelecao = chave;
    const input = this.docInput?.nativeElement;
    if (!input) return;
    input.value = '';
    input.click();
  }

  fecharModalVisualizar(): void {
    this.modalVisualizarAberto.set(false);
    this.imagemVisualizando.set(null);
  }

  async onDocumentoSelecionado(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const arquivo = input.files?.[0];
    const chave = this.documentoEmSelecao;
    this.documentoEmSelecao = null;

    if (!arquivo || !chave) return;

    this.arquivoDocumentoAtual = arquivo;
    this._chaveModal = chave;
    this.resultadoOcr.set(null);
    this.numeroDocumentoEditavel = '';
    this.camposDocumentoEditaveis = {};
    this.erroOcr.set('');
    this.progressoOcr.set(0);

    if (arquivo.type === 'application/pdf') {
      this.modalOcrAberto.set(true);
      this.erroOcr.set(
        'PDF detectado. O OCR automático só funciona com imagens. ' +
        'O arquivo será enviado assim mesmo — confira o número manualmente se precisar.'
      );
      return;
    }

    this.modalOcrAberto.set(true);
    this.processandoOcr.set(true);

    try {
      const { texto, confianca } = await this.ocrService.reconhecer(arquivo, (p) =>
        this.progressoOcr.set(p)
      );

      const tipoEsperado = MAPA_TIPO_OCR[chave];
      const resultado = this.parserService.parse(texto, tipoEsperado, confianca);

      this.resultadoOcr.set(resultado);
      this.numeroDocumentoEditavel = resultado.numero ?? '';
      this.camposDocumentoEditaveis = Object.fromEntries(
        Object.entries(resultado.campos).map(([k, v]) => [k, v ?? ''])
      );
    } catch (e) {
      console.error(e);
      this.erroOcr.set(
        'Não foi possível ler a imagem. Você pode informar o número manualmente ou tentar outra foto.'
      );
    } finally {
      this.processandoOcr.set(false);
    }
  }

  fecharModalOcr(): void {
    this.modalOcrAberto.set(false);
    this.resultadoOcr.set(null);
    this.erroOcr.set('');
    this.numeroDocumentoEditavel = '';
    this.camposDocumentoEditaveis = {};
    this.arquivoDocumentoAtual = null;
    this._chaveModal = null;
  }

  campoOcrKeys(): string[] {
    return Object.keys(this.camposDocumentoEditaveis);
  }

  rotuloCampoOcr(chave: string): string {
    const mapa: Record<string, string> = {
      cpf: 'CPF',
      validade: 'Validade',
      categoria: 'Categoria',
      nascimento: 'Nascimento',
      orgao: 'Órgão',
      dataEmissao: 'Data de emissão',
    };
    return mapa[chave] ?? chave;
  }

  async confirmarDocumento(): Promise<void> {
    const chave = this._chaveModal;
    if (!this.arquivoDocumentoAtual || !chave) return;

    const instrutorId = this.instrutorId();
    if (!instrutorId) {
      this.toastService.presentToast('Sessão inválida. Faça login novamente.', 'danger');
      return;
    }

    const tipoApi = MAPA_TIPO_OCR[chave];

    this.salvandoDocumento.set(true);
    try {
      await this.instrutorService
        .enviarDocumento(instrutorId, tipoApi, this.arquivoDocumentoAtual)
        .toPromise();

      if (this.numeroDocumentoEditavel) {
        if (chave === 'cnh') {
          await this.authService
            .atualizarPerfil({ cnh: this.numeroDocumentoEditavel })
            .toPromise();
        } else if (chave === 'credencial') {
          await this.authService
            .atualizarPerfil({ credencial: this.numeroDocumentoEditavel })
            .toPromise();
        }
      }

      const doc = this.documentosObrigatorios.find(d => d.chave === chave);
      if (doc) {
        doc.arquivoNome = this.arquivoDocumentoAtual.name;
        doc.enviado = true;
      }

      this.toastService.presentToast(
        `${doc?.titulo ?? 'Documento'} enviado com sucesso!`,
        'success'
      );
      this.fecharModalOcr();
      this.carregarDocumentosDoBanco(); // Atualiza a lista toda
    } catch (e: any) {
      console.error(e);
      this.toastService.presentToast(
        e?.message || 'Não foi possível enviar o documento. Tente novamente.',
        'danger'
      );
    } finally {
      this.salvandoDocumento.set(false);
    }
  }

  private instrutorId(): number | null {
    const raw = this.u()?.id;
    const n = Number(raw);
    return Number.isInteger(n) && n > 0 ? n : null;
  }

  goBack(): void {
    void this.router.navigateByUrl(this.isInstrutor() ? '/instrutor/home' : '/aluno/home');
  }

  navegar(rota: string): void {
    void this.router.navigateByUrl(rota);
  }

  fazerLogout(): void {
    this.authService.logout();
  }

  abrirDetalheConta(_secao: string): void {
    this.abrirModalEdicao();
  }

  irParaDisponibilidade(): void {
    this.navegar('/instrutor/agenda-disponibilidade');
  }

  abrirOpcao(opcao: string): void {
    switch (opcao) {
      case 'Notificações':
        this.toastService.presentToast(
          `Notificações: ${this.settingsService.notificacoes() ? this.t('ativadas') : this.t('desativadas')}`,
          'primary'
        );
        break;
      case 'Privacidade':
        void this.abrirPrivacidade();
        break;
      case 'Segurança':
        this.toastService.presentToast('Em breve: recursos de segurança.', 'primary');
        break;
      default:
        this.toastService.presentToast(opcao, 'primary');
    }
  }

  onImgError(event: Event): void {
    (event.target as HTMLImageElement).style.display = 'none';
  }

  async tratarTrocaFoto(): Promise<void> {
    const actionSheet = await this.actionSheetCtrl.create({
      header: this.t('alterarFoto'),
      buttons: [
        { text: this.t('tirarFoto'), icon: 'camera-outline', handler: () => this.abrirSeletor(true) },
        { text: this.t('galeria'), icon: 'image-outline', handler: () => this.abrirSeletor(false) },
        { text: this.t('cancelar'), role: 'cancel' }
      ]
    });
    await actionSheet.present();
  }

  private abrirSeletor(usarCamera: boolean): void {
    const input = this.fileInput?.nativeElement;
    if (!input) return;
    if (usarCamera) input.setAttribute('capture', 'environment');
    else input.removeAttribute('capture');
    input.value = '';
    input.click();
  }

  async onFotoSelecionada(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const arquivo = input.files?.[0];
    if (!arquivo) return;

    if (!arquivo.type.startsWith('image/')) {
      this.toastService.presentToast(this.t('fotoInvalida'), 'danger');
      return;
    }

    this.carregandoSalvar = true;
    this.authService.uploadFoto(arquivo).subscribe({
      next: () => {
        this.carregandoSalvar = false;
        this.toastService.presentToast(this.t('fotoAtualizada'), 'success');
      },
      error: () => {
        this.carregandoSalvar = false;
        this.toastService.presentToast(this.t('erroSalvar'), 'danger');
      }
    });
  }

  private formVazio(): EditForm {
    return {
      nome: '',
      email: '',
      telefone: '',
      cnh: '',
      credencial: '',
      veiculoModelo: '',
      veiculoPlaca: '',
      veiculoAno: '',
      valorHora: null,
      cep: '',
      logradouro: '',
      bairro: '',
      cidade: '',
      numero: '',
      complemento: '',
      biografia: ''
    };
  }

  abrirModalEdicao(): void {
    const u = this.u();
    this.editForm = {
      nome: u?.nome || '',
      email: u?.email || '',
      telefone: u?.telefone || '',
      cnh: u?.cnh || '',
      credencial: u?.credencial || '',
      veiculoModelo: u?.veiculoModelo || u?.veiculo || '',
      veiculoPlaca: u?.veiculoPlaca || '',
      veiculoAno: u?.veiculoAno || '',
      valorHora: u?.valorHora ?? null,
      cep: u?.cep || '',
      logradouro: u?.logradouro || '',
      bairro: u?.bairro || '',
      cidade: u?.cidade || '',
      numero: u?.numero || '',
      complemento: u?.complemento || '',
      biografia: u?.biografia || ''
    };
    this.isModalEdicaoAberto = true;
  }

  fecharModalEdicao(): void {
    this.isModalEdicaoAberto = false;
  }

  salvarPerfil(): void {
    const f = this.editForm;
    const nome = (f.nome || '').trim();
    const email = (f.email || '').trim();

    if (!nome || !/^\S+@\S+\.\S+$/.test(email)) {
      this.toastService.presentToast(this.t('dadosInvalidos'), 'danger');
      return;
    }

    const dados: Record<string, unknown> = {
      nome,
      email,
      telefone: (f.telefone || '').trim(),
      cep: (f.cep || '').trim(),
      logradouro: (f.logradouro || '').trim(),
      bairro: (f.bairro || '').trim(),
      cidade: (f.cidade || '').trim(),
      numero: (f.numero || '').trim(),
      complemento: (f.complemento || '').trim()
    };

    if (this.isInstrutor()) {
      const bruto = f.valorHora;
      const valorHora = bruto === null || bruto === '' ? null : Number(bruto);

      if (valorHora !== null && (Number.isNaN(valorHora) || valorHora < 0)) {
        this.toastService.presentToast(this.t('valorInvalido'), 'danger');
        return;
      }

      Object.assign(dados, {
        cnh: (f.cnh || '').trim(),
        credencial: (f.credencial || '').trim(),
        veiculoModelo: (f.veiculoModelo || '').trim(),
        veiculoPlaca: (f.veiculoPlaca || '').trim().toUpperCase(),
        veiculoAno: (f.veiculoAno || '').toString().trim(),
        biografia: (f.biografia || '').trim(),
        valorHora
      });
    }

    this.persistir(dados, 'perfilAtualizado', () => {
      this.isModalEdicaoAberto = false;
    });
  }

  private persistir(
    dados: Record<string, unknown>,
    msgSucesso: string,
    aoSucesso?: () => void
  ): void {
    this.carregandoSalvar = true;

    this.authService.atualizarPerfil(dados).subscribe({
      next: () => {
        this.carregandoSalvar = false;
        aoSucesso?.();
        this.toastService.presentToast(this.t(msgSucesso), 'success');
      },
      error: () => {
        this.carregandoSalvar = false;
        this.toastService.presentToast(this.t('erroSalvar'), 'danger');
      }
    });
  }

  toggleDarkMode(event: CustomEvent): void {
    this.settingsService.setDarkMode(!!event.detail.checked);
  }

  toggleNotificacoes(event: CustomEvent): void {
    this.settingsService.setNotificacoes(!!event.detail.checked);
  }

  async alterarTamanhoTexto(): Promise<void> {
    const current = this.settingsService.fontSize();
    const opcoes: FontSize[] = ['Pequeno', 'Normal', 'Grande'];

    const alert = await this.alertCtrl.create({
      header: this.t('tamanhoTexto'),
      inputs: opcoes.map((op) => ({
        type: 'radio',
        label: this.t(`fs_${op}`),
        value: op,
        checked: current === op
      })),
      buttons: [
        { text: this.t('cancelar'), role: 'cancel' },
        {
          text: this.t('confirmar'),
          handler: (val: FontSize) => {
            if (val) {
              this.settingsService.setFontSize(val);
              this.toastService.presentToast(
                `${this.t('tamanhoAlterado')}: ${this.t(`fs_${val}`)}`,
                'success'
              );
            }
          }
        }
      ]
    });
    await alert.present();
  }

  async alterarLinguagem(): Promise<void> {
    const current = this.settingsService.language();
    const opcoes: Language[] = ['Português (BR)', 'English (US)', 'Español'];

    const alert = await this.alertCtrl.create({
      header: this.t('idiomaTitulo'),
      inputs: opcoes.map((op) => ({
        type: 'radio',
        label: op,
        value: op,
        checked: current === op
      })),
      buttons: [
        { text: this.t('cancelar'), role: 'cancel' },
        {
          text: this.t('confirmar'),
          handler: (val: Language) => {
            if (val) {
              this.settingsService.setLanguage(val);
              this.toastService.presentToast(`${this.t('idiomaAlterado')}: ${val}`, 'success');
            }
          }
        }
      ]
    });
    await alert.present();
  }

  async abrirPrivacidade(): Promise<void> {
    const alert = await this.alertCtrl.create({
      header: this.t('privacidade'),
      subHeader: 'Quem pode ver suas informações',
      message: 'Você controla o que outros usuários enxergam no seu perfil.',
      inputs: [
        {
          type: 'checkbox',
          label: this.t('mostrarTelefone'),
          value: 'telefone',
          checked: !!this.u()?.mostrarTelefone
        }
      ],
      cssClass: 'privacy-alert',
      buttons: [
        { text: this.t('cancelar'), role: 'cancel' },
        {
          text: this.t('confirmar'),
          handler: (marcados: string[]) => {
            this.persistir(
              { mostrarTelefone: (marcados || []).includes('telefone') },
              'perfilAtualizado'
            );
          }
        }
      ]
    });
    await alert.present();
  }
}