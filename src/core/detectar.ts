import { validarCpf } from './cpf';
import { validarCnpj } from './cnpj';
import { encontrarPix } from './pix';

export type TipoDocumento = 'cpf' | 'cnpj' | 'pix';

export interface Achado {
  tipo: TipoDocumento;
  inicio: number;
  fim: number;
  texto: string;
}

/**
 * Padrões formatados aparecem no hover mesmo se inválidos (para avisar que estão errados).
 * Padrões só com dígitos aparecem apenas se forem válidos, para não poluir o hover de
 * qualquer número de 11 ou 14 dígitos (telefones, timestamps, IDs…).
 */
const PADROES: { tipo: 'cpf' | 'cnpj'; regex: RegExp; soSeValido: boolean }[] = [
  { tipo: 'cnpj', regex: /(?<![0-9A-Za-z])[0-9A-Za-z]{2}\.[0-9A-Za-z]{3}\.[0-9A-Za-z]{3}\/[0-9A-Za-z]{4}-\d{2}(?![0-9A-Za-z])/g, soSeValido: false },
  { tipo: 'cpf', regex: /(?<![\d.])\d{3}\.\d{3}\.\d{3}-\d{2}(?!\d)/g, soSeValido: false },
  { tipo: 'cnpj', regex: /(?<![0-9A-Za-z])[0-9A-Za-z]{12}\d{2}(?![0-9A-Za-z])/g, soSeValido: true },
  { tipo: 'cpf', regex: /(?<![0-9A-Za-z])\d{11}(?![0-9A-Za-z])/g, soSeValido: true },
];

export function detectarNaPosicao(linha: string, posicao: number): Achado | undefined {
  // Pix primeiro: um payload Pix contém trechos que pareceriam CPF/CNPJ.
  for (const pix of encontrarPix(linha)) {
    if (posicao >= pix.inicio && posicao <= pix.fim) {
      return { tipo: 'pix', inicio: pix.inicio, fim: pix.fim, texto: pix.payload };
    }
  }

  for (const { tipo, regex, soSeValido } of PADROES) {
    for (const m of linha.matchAll(regex)) {
      const inicio = m.index!;
      const fim = inicio + m[0].length;
      if (posicao < inicio || posicao > fim) continue;
      const valido = tipo === 'cpf' ? validarCpf(m[0]) : validarCnpj(m[0]);
      if (soSeValido && !valido) continue;
      return { tipo, inicio, fim, texto: m[0] };
    }
  }
  return undefined;
}
