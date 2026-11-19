/** Região fiscal indicada pelo 9º dígito do CPF. */
const REGIOES_FISCAIS = [
  'RS',
  'DF, GO, MS, MT e TO',
  'AC, AM, AP, PA, RO e RR',
  'CE, MA e PI',
  'AL, PB, PE e RN',
  'BA e SE',
  'MG',
  'ES e RJ',
  'SP',
  'PR e SC',
];

export function limparCpf(entrada: string): string {
  return entrada.replace(/[.\-\s]/g, '');
}

function digitoVerificador(base: string): number {
  const pesoInicial = base.length + 1;
  let soma = 0;
  for (let i = 0; i < base.length; i++) {
    soma += Number(base[i]) * (pesoInicial - i);
  }
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

export function validarCpf(entrada: string): boolean {
  const cpf = limparCpf(entrada);
  if (!/^\d{11}$/.test(cpf)) return false;
  if (/^(\d)\1{10}$/.test(cpf)) return false;
  const d1 = digitoVerificador(cpf.slice(0, 9));
  const d2 = digitoVerificador(cpf.slice(0, 9) + d1);
  return cpf.endsWith(`${d1}${d2}`);
}

export function formatarCpf(entrada: string): string {
  const cpf = limparCpf(entrada);
  return `${cpf.slice(0, 3)}.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-${cpf.slice(9)}`;
}

export function regiaoFiscalCpf(entrada: string): string {
  return REGIOES_FISCAIS[Number(limparCpf(entrada)[8])];
}

export function gerarCpf(aleatorio: () => number = Math.random): string {
  let base: string;
  do {
    base = Array.from({ length: 9 }, () => Math.floor(aleatorio() * 10)).join('');
  } while (/^(\d)\1{8}$/.test(base));
  const d1 = digitoVerificador(base);
  const d2 = digitoVerificador(base + d1);
  return `${base}${d1}${d2}`;
}
