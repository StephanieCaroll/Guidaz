import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

export interface AvaliacaoRecebida {
  id: number;
  nomeAluno: string;
  nota: number;
  comentario?: string | null;
  data?: string | null;
}

export interface InstrutorDetalhe {
  id: number;
  nome: string;
  cidade?: string;
  bairro?: string;
  chavePix?: string | null;
  valorHora?: number | null;
  notaMedia?: number | null;
  totalAvaliacoes?: number;
  avaliacoes?: AvaliacaoRecebida[];
}

export interface DocumentoInstrutorApi {
  tipo: 'CNH' | 'CREDENCIAL' | 'CERTIDAO';
  nomeArquivo: string;
  enviadoEm: string;
}

@Injectable({ providedIn: 'root' })
export class InstrutorService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  buscar(id: number): Observable<InstrutorDetalhe> {
    return this.http.get<InstrutorDetalhe>(`${this.api}/instrutores/${id}`);
  }

  listarDocumentos(instrutorId: number): Observable<DocumentoInstrutorApi[]> {
    return this.http.get<DocumentoInstrutorApi[]>(`${this.api}/instrutores/${instrutorId}/documentos`);
  }

  enviarDocumento(instrutorId: number, tipo: string, arquivo: File): Observable<DocumentoInstrutorApi> {
    const form = new FormData();
    form.append('arquivo', arquivo);
    return this.http.post<DocumentoInstrutorApi>(
      `${this.api}/instrutores/${instrutorId}/documentos/${tipo.toUpperCase()}`,
      form
    );
  }

  enviarDocumentoComNumero(
    instrutorId: number,
    tipo: string,
    arquivo: File,
    numero: string
  ): Observable<DocumentoInstrutorApi> {
    const form = new FormData();
    form.append('arquivo', arquivo);
    form.append('numero', numero);
    return this.http.post<DocumentoInstrutorApi>(
      `${this.api}/instrutores/${instrutorId}/documentos/${tipo.toUpperCase()}`,
      form
    );
  }
}