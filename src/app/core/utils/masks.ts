import { AbstractControl, ValidationErrors } from '@angular/forms';

const digitos = (v: string) => v.replace(/\D/g, '');

export const maskCpf = (v: string): string => {
  const d = digitos(v).slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/^(\d{3})\.(\d{3})\.(\d{3})(\d)/, '$1.$2.$3-$4');
};

export const maskTelefone = (v: string): string => {
  const d = digitos(v).slice(0, 11);
  if (!d) return '';
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};

export const maskCep = (v: string): string => {
  const d = digitos(v).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
};

export const maskData = (v: string): string => {
  const d = digitos(v).slice(0, 8);
  return d
    .replace(/^(\d{2})(\d)/, '$1/$2')
    .replace(/^(\d{2})\/(\d{2})(\d)/, '$1/$2/$3');
};

export const PATTERNS = {
  cpf: /^\d{3}\.\d{3}\.\d{3}-\d{2}$/,
  telefone: /^\(\d{2}\) \d{4,5}-\d{4}$/,
  cep: /^\d{5}-\d{3}$/,
  data: /^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/,
} as const;

/** Confere os dígitos verificadores do CPF. */
export function cpfValido(valor: string): boolean {
  const d = digitos(valor ?? '');
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  for (let t = 9; t < 11; t++) {
    let soma = 0;
    for (let i = 0; i < t; i++) soma += Number(d[i]) * (t + 1 - i);
    let dv = (soma * 10) % 11;
    if (dv === 10) dv = 0;
    if (dv !== Number(d[t])) return false;
  }
  return true;
}

export function cpfValidator(c: AbstractControl): ValidationErrors | null {
  const v = String(c.value ?? '');
  if (!PATTERNS.cpf.test(v)) return null;
  return cpfValido(v) ? null : { cpfInvalido: true };
}

export function nascimentoValidator(c: AbstractControl): ValidationErrors | null {
  const v = String(c.value ?? '');
  if (!PATTERNS.data.test(v)) return null;
  const [dia, mes, ano] = v.split('/').map(Number);
  const data = new Date(ano, mes - 1, dia);
  if (data.getFullYear() !== ano || data.getMonth() !== mes - 1 || data.getDate() !== dia) {
    return { nascimentoInvalido: 'Data de nascimento inválida.' };
  }
  const hoje = new Date();
  let idade = hoje.getFullYear() - ano;
  if (hoje.getMonth() < mes - 1 || (hoje.getMonth() === mes - 1 && hoje.getDate() < dia)) idade--;
  if (idade < 18) return { nascimentoInvalido: 'É necessário ter 18 anos ou mais.' };
  if (idade > 110) return { nascimentoInvalido: 'Data de nascimento inválida.' };
  return null;
}
