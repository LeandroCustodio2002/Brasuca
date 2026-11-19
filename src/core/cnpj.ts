/**
 * CNPJ numérico e alfanumérico (IN RFB nº 2.229/2024).
 * Os 12 primeiros caracteres podem ser [0-9A-Z]; os 2 últimos (DV) são sempre dígitos.
 * Cada caractere vale (código ASCII − 48): '0'..'9' → 0..9, 'A' → 17 … 'Z' → 42.
 * Para CNPJ só com dígitos o cálculo é idêntico ao tradicional.
 */
const PESOS_DV1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const PESOS_DV2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const ALFANUMERICOS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function limparCnpj(entrada: string): string {
  return entrada.replace(/[.\/\-\s]/g, '').toUpperCase();
}

function digitoVerificador(base: string, pesos: number[]): number {
  let soma = 0;
  for (let i = 0; i < base.length; i++) {
    soma += (base.charCodeAt(i) - 48) * pesos[i];
  }
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

function calcularDvs(base: string): string {
  const d1 = digitoVerificador(base, PESOS_DV1);
  const d2 = digitoVerificador(base + d1, PESOS_DV2);
  return `${d1}${d2}`;
}

export function validarCnpj(entrada: string): boolean {
  const cnpj = limparCnpj(entrada);
  if (!/^[0-9A-Z]{12}\d{2}$/.test(cnpj)) return false;
  if (/^(\d)\1{13}$/.test(cnpj)) return false;
  return cnpj.slice(12) === calcularDvs(cnpj.slice(0, 12));
}

export function cnpjEhAlfanumerico(entrada: string): boolean {
  return /[A-Z]/.test(limparCnpj(entrada));
}

export function formatarCnpj(entrada: string): string {
  const c = limparCnpj(entrada);
  return `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}`;
}

/** "Matriz" para ordem 0001, senão "Filial 0002" etc. */
export function estabelecimentoCnpj(entrada: string): string {
  const ordem = limparCnpj(entrada).slice(8, 12);
  return ordem === '0001' ? 'Matriz' : `Filial ${ordem}`;
}

export function gerarCnpj(
  opcoes: { alfanumerico?: boolean } = {},
  aleatorio: () => number = Math.random,
): string {
  const alfabeto = opcoes.alfanumerico ? ALFANUMERICOS : '0123456789';
  let raiz: string;
  do {
    raiz = Array.from({ length: 8 }, () => alfabeto[Math.floor(aleatorio() * alfabeto.length)]).join('');
  } while (
    (opcoes.alfanumerico && !/[A-Z]/.test(raiz)) ||
    (!opcoes.alfanumerico && /^(\d)\1{7}$/.test(raiz))
  );
  const base = `${raiz}0001`;
  return base + calcularDvs(base);
}
