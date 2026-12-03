import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { CadastroDraft, DadosCadastro, Perfil, Usuario } from '../models/user.model';
import { environment } from '../../../environments/environment';
import { limparToken, lerToken, salvarToken } from '../utils/token.storage';

type Resultado =
  | { ok: true; perfil: Perfil }
  | { ok: false; erro: string };

const KEY_SESSION = 'guidaz_session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  readonly draft = signal<CadastroDraft | null>(null);

  private readonly _token = signal<string | null>(lerToken());
  private readonly _usuario = signal<Usuario | null>(this.lerSessao());
  readonly usuario = this._usuario.asReadonly();
  /** Só vale como logado quem tem sessão E token */
  readonly logado = computed(() => this._usuario() !== null && this._token() !== null);

  rotaInicial(perfil: Perfil): string {
    return perfil === 'instrutor' ? '/instrutor/home' : '/aluno/home';
  }

  private resolverPerfil(valor: unknown, fallback: Perfil = 'aluno'): Perfil {
    const normalizado = (valor ?? '').toString().trim().toLowerCase();
    return normalizado === 'instrutor' ? 'instrutor' : fallback;
  }

  private resolverId(reg: any): string | number | undefined {
    if (!reg) return undefined;
    return reg.id ?? reg.codigo ?? reg.idInstrutor ?? reg.idAluno ?? reg.idUsuario;
  }

  private endpointUsuario(perfil?: Perfil): string {
    const perfilEfetivo = perfil ?? this.resolverPerfil(this._usuario()?.perfil, 'aluno');
    return perfilEfetivo === 'instrutor'
      ? `${this.apiUrl}/instrutores`
      : `${this.apiUrl}/alunos`;
  }

  private normalizarPayloadAtualizacao(dados: Record<string, unknown>): Record<string, unknown> {
    const copia: Record<string, unknown> = { ...dados };

    if ('veiculoAno' in copia) {
      const rawAno = copia['veiculoAno'];
      if (rawAno === null || rawAno === undefined || String(rawAno).trim() === '') {
        copia['veiculoAno'] = null;
      } else {
        const parsed = Number(String(rawAno).trim());
        copia['veiculoAno'] = Number.isNaN(parsed) ? null : Math.trunc(parsed);
      }
    }

    if ('valorHora' in copia) {
      const rawValor = copia['valorHora'];
      if (rawValor === null || rawValor === undefined || String(rawValor).trim() === '') {
        copia['valorHora'] = null;
      } else {
        const parsed = Number(rawValor);
        copia['valorHora'] = Number.isNaN(parsed) ? null : parsed;
      }
    }

    return copia;
  }

  // LOGIN
  login(email: string, senha: string): Observable<Resultado> {
    this.limparSessaoLocal(); // evita vazamento de dados entre contas

    return this.http
      .post<any>(`${this.apiUrl}/auth/login`, { email: email.trim().toLowerCase(), senha })
      .pipe(
        map((resp): Resultado => {
          const bruto = resp?.usuario ?? resp;
          const token = resp?.token;
          if (!token || !bruto) {
            return { ok: false, erro: 'Resposta inválida do servidor.' };
          }
          const perfil = this.resolverPerfil(resp?.perfil ?? bruto?.perfil, 'aluno');
          this.abrirSessao({ ...bruto, id: this.resolverId(bruto), perfil }, token);
          return { ok: true, perfil };
        }),
        catchError((err) =>
          of<Resultado>({
            ok: false,
            erro:
              err?.status === 401 || err?.status === 400
                ? 'E-mail ou senha incorretos.'
                : 'Erro ao conectar com o servidor.'
          })
        )
      );
  }

  // CADASTRO
  cadastrar(dados: DadosCadastro, dadosEspecificos?: any): Observable<Resultado> {
    const draft = this.draft();
    if (!draft) return of({ ok: false, erro: 'Preencha primeiro e-mail e senha.' });

    const perfilDraft = this.resolverPerfil(draft.perfil, 'aluno');
    const payload = this.normalizarPayloadAtualizacao({
      ...dados,
      email: draft.email.trim().toLowerCase(),
      senha: draft.senha,
      perfil: perfilDraft,
      ...dadosEspecificos
    });
    const endpoint = perfilDraft === 'instrutor'
      ? `${this.apiUrl}/instrutores/cadastrar`
      : `${this.apiUrl}/alunos/cadastrar`;

    return this.http.post<any>(endpoint, payload).pipe(
      map((resp): Resultado => {
        const bruto = resp?.usuario;
        const token = resp?.token;
        if (!token || !bruto) {
          return { ok: false, erro: 'Resposta inválida do servidor.' };
        }
        this.abrirSessao({ ...bruto, id: this.resolverId(bruto), perfil: perfilDraft }, token);
        this.draft.set(null);
        return { ok: true, perfil: perfilDraft };
      }),
      catchError((err) => {
        const msg = typeof err?.error?.erro === 'string'
          ? err.error.erro
          : 'Erro ao realizar cadastro no servidor.';
        return of<Resultado>({ ok: false, erro: msg });
      })
    );
  }

  // BUSCAR DO BANCO
  buscarDoBanco(): Observable<Usuario | null> {
    const atual = this._usuario();
    if (!atual) return of(null);

    const id = this.resolverId(atual);
    if (!id) return of(atual);

    const perfilAtual = this.resolverPerfil(atual.perfil, 'aluno');
    return this.http.get<Usuario>(`${this.endpointUsuario(perfilAtual)}/${id}`).pipe(
      map((usuarioBanco: any) => {
        if (!usuarioBanco) return atual;
        const { senha: _senha, ...bancoLimpo } = usuarioBanco;
        const atualizado: Usuario = {
          ...atual,
          ...Object.fromEntries(
            Object.entries(bancoLimpo).filter(([, v]) => v !== undefined && v !== null)
          ),
          id: this.resolverId(bancoLimpo) || id,
          perfil: perfilAtual
        } as Usuario;
        this._usuario.set(atualizado);
        this.salvarSessao(atualizado);
        return atualizado;
      }),
      catchError((err) => {
        console.warn('Aviso: Não foi possível sincronizar com o servidor. Usando dados locais.', err.status);
        return of(atual);
      })
    );
  }

  // ATUALIZAR PERFIL
  atualizarPerfil(dadosNovos: Record<string, unknown>): Observable<Usuario> {
    const atual = this._usuario();
    const id = this.resolverId(atual);

    if (!atual || !id) {
      return throwError(() => new Error('ID_DO_USUARIO_INVALIDO'));
    }

    const perfilAtual = this.resolverPerfil(atual.perfil, 'aluno');
    const url = `${this.endpointUsuario(perfilAtual)}/${id}`;
    const novosNormalizados = this.normalizarPayloadAtualizacao(dadosNovos);
    const payloadCompleto = this.normalizarPayloadAtualizacao({ ...atual, ...novosNormalizados, id });

    delete (payloadCompleto as any).senha;
    delete (payloadCompleto as any).perfil;

    return this.http.put(url, payloadCompleto, { responseType: 'text' }).pipe(
      map((resp: any) => {
        let respostaJson: any = null;
        try { respostaJson = resp ? JSON.parse(resp) : null; } catch (e) {}

        const { senha: _sNovos, ...novosLimpos } = novosNormalizados as any;
        const { senha: _sResp, ...respLimpa } = respostaJson ?? {};
        const respSemNulos = Object.fromEntries(
          Object.entries(respLimpa).filter(([, v]) => v !== undefined && v !== null)
        );

        const atualizado: Usuario = {
          ...atual,
          ...novosLimpos,
          ...respSemNulos,
          id,
          perfil: perfilAtual
        } as Usuario;

        this._usuario.set(atualizado);
        this.salvarSessao(atualizado);
        return atualizado;
      }),
      catchError((err) => {
        console.error('Erro real na API ao atualizar:', err);
        return throwError(() => err);
      })
    );
  }

  // UPLOAD FOTO DE PERFIL
  uploadFoto(file: File): Observable<Usuario> {
    const usuario = this._usuario();
    const id = this.resolverId(usuario);

    if (!usuario || !id) {
      return throwError(() => new Error('USUARIO_NAO_LOGADO'));
    }

    const perfilAtual = this.resolverPerfil(usuario.perfil, 'aluno');
    const url = `${this.endpointUsuario(perfilAtual)}/${id}/foto`;

    const formData = new FormData();
    formData.append('foto', file);

    return this.http.post<Usuario>(url, formData).pipe(
      map((resp: any) => {
        const { senha: _sRet, ...retornadoLimpo } = resp ?? {};
        const respSemNulos = Object.fromEntries(
          Object.entries(retornadoLimpo).filter(([, v]) => v !== undefined && v !== null)
        );
        const atualizado: Usuario = { ...usuario, ...respSemNulos, id, perfil: perfilAtual } as Usuario;
        this._usuario.set(atualizado);
        this.salvarSessao(atualizado);
        return atualizado;
      }),
      catchError((err) => {
        console.error('Erro ao fazer upload da foto de perfil:', err);
        return throwError(() => err);
      })
    );
  }

  // ALTERAR SENHA
  alterarSenha(atualSenha: string, novaSenha: string): Observable<void> {
    const usuario = this._usuario();
    if (!usuario) return throwError(() => new Error('USUARIO_NAO_LOGADO'));

    const perfilAtual = this.resolverPerfil(usuario.perfil, 'aluno');
    return this.http
      .put<void>(`${this.endpointUsuario(perfilAtual)}/alterar-senha`, { senhaAtual: atualSenha, novaSenha })
      .pipe(
        catchError((err) => {
          const msg = String(err?.error?.erro ?? '').toLowerCase();
          return throwError(() => new Error(msg.includes('atual') ? 'SENHA_ATUAL' : 'ERRO_SENHA'));
        })
      );
  }

  // LOGOUT E SESSÃO
  logout(): void {
    this.draft.set(null);
    this.limparSessaoLocal();
    void this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  private limparSessaoLocal(): void {
    this._usuario.set(null);
    this._token.set(null);
    limparToken();
    try { localStorage.removeItem(KEY_SESSION); } catch {}
  }

  private abrirSessao(reg: any, token: string): void {
    const { senha: _senha, ...usuario } = reg;
    const perfil = this.resolverPerfil(usuario?.perfil, 'aluno');
    const id = this.resolverId(usuario);
    const sessao = { ...usuario, ...(id !== undefined ? { id } : {}), perfil } as Usuario;
    salvarToken(token);
    this._token.set(token);
    this.salvarSessao(sessao);
    this._usuario.set(sessao);
  }

  private salvarSessao(usuario: Usuario): void {
    try { localStorage.setItem(KEY_SESSION, JSON.stringify(usuario)); } catch {}
  }

  private lerSessao(): Usuario | null {
    try {
      const raw = localStorage.getItem(KEY_SESSION);
      return raw ? (JSON.parse(raw) as Usuario) : null;
    } catch {
      return null;
    }
  }
}
