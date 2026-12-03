const KEY_TOKEN = 'guidaz_token';

export function lerToken(): string | null {
  try {
    return localStorage.getItem(KEY_TOKEN);
  } catch {
    return null;
  }
}

export function salvarToken(token: string): void {
  try {
    localStorage.setItem(KEY_TOKEN, token);
  } catch {
    /* armazenamento indisponível */
  }
}

export function limparToken(): void {
  try {
    localStorage.removeItem(KEY_TOKEN);
  } catch {
    /* armazenamento indisponível */
  }
}
