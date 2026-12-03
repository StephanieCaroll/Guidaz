import { Injectable } from '@angular/core';
import { ResultadoOcr, TipoDocumentoOcr } from '../models/documento.model';

@Injectable({ providedIn: 'root' })
export class DocumentoParserService {
  detectarTipo(texto: string): TipoDocumentoOcr | null {
    const t = this.normalizar(texto);
    if (t.includes('HABILITACAO') || t.includes('CNH')) return 'CNH';
    if (t.includes('CREDENCIAL') || (t.includes('DETRAN') && t.includes('INSTRUTOR'))) return 'CREDENCIAL';
    if (t.includes('CERTIDAO') || t.includes('NADA CONSTA')) return 'CERTIDAO';
    return null;
  }

  parse(texto: string, tipo: TipoDocumentoOcr, confianca: number): ResultadoOcr {
    const t = this.normalizar(texto);
    let numero: string | null = null;
    const campos: Record<string, string | null> = {};

    const limpo = t.replace(/[^A-Z0-9.\/\- ]/g, ' ').replace(/\s+/g, ' ').toUpperCase();
    const semEspacos = limpo.replace(/\s/g, '');
    const numerico = semEspacos.replace(/O/g, '0').replace(/[I|L]/g, '1').replace(/S/g, '5');

    if (tipo === 'CNH') {
      const cpfMatch = numerico.match(/(\d{3}\.\d{3}\.\d{3}-\d{2})/);
      campos['cpf'] = cpfMatch ? cpfMatch[1] : null;

      const datas = numerico.match(/(\d{2}\/\d{2}\/\d{4})/g);
      if (datas && datas.length > 0) {
        const datasOrdenadas = datas.sort((a, b) => {
          const [diaA, mesA, anoA] = a.split('/').map(Number);
          const [diaB, mesB, anoB] = b.split('/').map(Number);
          return new Date(anoA, mesA - 1, diaA).getTime() - new Date(anoB, mesB - 1, diaB).getTime();
        });
        campos['nascimento'] = datasOrdenadas[0];
        campos['validade'] = datasOrdenadas[datasOrdenadas.length - 1];
      }

      const regMatch = numerico.match(/(\d{11})/);
      numero = regMatch ? regMatch[1] : null;

      const catMatch = t.match(/(?:CAT[^\w]*|HAB[^\w]*)(AB|AC|AD|AE|[A-E])\b/i) ?? t.match(/\b(AB|AC|AD|AE|[A-E])\b/);
      campos['categoria'] = catMatch ? catMatch[1] : null;
    }

    if (tipo === 'CREDENCIAL') {
      const credMatch = numerico.match(/(\d{8,14})/);
      numero = credMatch ? credMatch[1] : null;

      const datas = numerico.match(/(\d{2}\/\d{2}\/\d{4})/g);
      campos['validade'] = datas && datas.length > 0 ? datas[datas.length - 1] : null;
     
      if (!numero) {
        const credPerto = limpo.match(/CREDENCIAL[^0-9]*(\d{5,})/);
        if (credPerto) numero = credPerto[1];
      }
      
      campos['orgao'] = 'DETRAN';
    }

    if (tipo === 'CERTIDAO') {
      const certMatch = numerico.match(/(?:CODIGO|PROTOCOLO)[^0-9]*([0-9A-Z.\/-]{6,})/) || numerico.match(/(\d{2}\.\d{3}\.\d{3}-\d)/);
      numero = certMatch ? certMatch[1] : null;
      const datas = numerico.match(/(\d{2}\/\d{2}\/\d{4})/g);
      campos['dataEmissao'] = datas && datas.length > 0 ? datas[0] : null;
      campos['validade'] = datas && datas.length > 1 ? datas[datas.length - 1] : null;
    }

    return {
      tipo,
      numero,
      campos,
      textoBruto: texto,
      confianca,
      processadoEm: new Date().toISOString(),
    };
  }

  private normalizar(s: string): string {
    return String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  }
}