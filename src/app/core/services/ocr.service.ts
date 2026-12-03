import { Injectable } from '@angular/core';
import { createWorker, Worker } from 'tesseract.js';

@Injectable({ providedIn: 'root' })
export class OcrService {
  private workerPromise: Promise<Worker> | null = null;

  async reconhecer(
    imagem: File | Blob | string,
    onProgress?: (pct: number) => void
  ): Promise<{ texto: string; confianca: number }> {
    const worker = await this.getWorker();

    const resultadoInteiro = await worker.recognize(imagem as any);
    
    const imagemRecortada = await this.recortarParteInferior(imagem);
    const resultadoRecorte = await worker.recognize(imagemRecortada as any);

    const texto = String(resultadoInteiro?.data?.text ?? '').replace(/\r/g, '').trim() + 
                  '\n--- CORTE INFERIOR ---\n' + 
                  String(resultadoRecorte?.data?.text ?? '').replace(/\r/g, '').trim();

    const confianca = Math.max(
      Number(resultadoInteiro?.data?.confidence ?? 0),
      Number(resultadoRecorte?.data?.confidence ?? 0)
    );

    onProgress?.(100);
    return { texto, confianca };
  }

  private getWorker(): Promise<Worker> {
    if (!this.workerPromise) {
      this.workerPromise = createWorker('por', 1, { logger: () => {} });
    }
    return this.workerPromise;
  }

  async encerrar(): Promise<void> {
    if (this.workerPromise) {
      const w = await this.workerPromise;
      await w.terminate();
      this.workerPromise = null;
    }
  }

  private recortarParteInferior(imagem: File | Blob | string): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'Anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(imagem as string);

        const startY = img.height * 0.55; 
        const alturaRecorte = img.height * 0.45;

        canvas.width = img.width * 2;
        canvas.height = alturaRecorte * 2;

        ctx.drawImage(img, 0, startY, img.width, alturaRecorte, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = (e) => reject(e);
      img.src = typeof imagem === 'string' ? imagem : URL.createObjectURL(imagem);
    });
  }
}