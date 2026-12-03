export type TipoDocumentoOcr = 'CNH' | 'CREDENCIAL' | 'CERTIDAO';

export interface ResultadoOcr {
  tipo: TipoDocumentoOcr;
  /** Número principal (registro da CNH, nº credencial, protocolo da certidão) */
  numero: string | null;
  /** Campos extras que o OCR achou (validade, categoria, etc.) */
  campos: Record<string, string | null>;
  /** Texto cru que o Tesseract devolveu (pra debug e conferência) */
  textoBruto: string;
  /** 0..100 — confiança média reportada pelo Tesseract */
  confianca: number;
  /** ISO date */
  processadoEm: string;
}

export interface DocumentoParaEnvio {
  tipo: TipoDocumentoOcr;
  arquivo: File;
  resultado: ResultadoOcr;
  numeroConfirmado: string;
  camposConfirmados: Record<string, string>;
}