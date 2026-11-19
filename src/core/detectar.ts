import { validarCpf } from './cpf';
import { validarCnpj } from './cnpj';
import { decodificarPix, encontrarPix } from './pix';
import { encontrarTelefones, InfoTelefone } from './telefone';

export type TipoDocumento = 'cpf' | 'cnpj' | 'pix' | 'telefone';

export interface Achado {
  tipo: TipoDocumento;
  inicio: number;
  fim: number;
  texto: string;
  /** Dígito verificador (CPF/CNPJ), CRC (Pix) ou DDD (telefone) confere. */
  valido: boolean;
  telefone?: InfoTelefone;
}

/**
 * Padrões formatados são detectados mesmo se inválidos (para avisar que estão errados).
 * Padrões só com dígitos são detectados apenas se forem válidos, para não marcar
 * qualquer número de 11 ou 14 dígitos (telefones, timestamps, IDs…).
 */
const PADROES: { tipo: 'cpf' | 'cnpj'; regex: RegExp; soSeValido: boolean }[] = [
  { tipo: 'cnpj', regex: /(?<![0-9A-Za-z])[0-9A-Za-z]{2}\.[0-9A-Za-z]{3}\.[0-9A-Za-z]{3}\/[0-9A-Za-z]{4}-\d{2}(?![0-9A-Za-z])/g, soSeValido: false },
  { tipo: 'cpf', regex: /(?<![\d.])\d{3}\.\d{3}\.\d{3}-\d{2}(?!\d)/g, soSeValido: false },
  { tipo: 'cnpj', regex: /(?<![0-9A-Za-z])[0-9A-Za-z]{12}\d{2}(?![0-9A-Za-z])/g, soSeValido: true },
  { tipo: 'cpf', regex: /(?<![0-9A-Za-z])\d{11}(?![0-9A-Za-z])/g, soSeValido: true },
];

/** Tudo o que o Brasuca reconhece numa linha, sem sobreposição, em ordem de posição. */
export function detectarTodos(linha: string): Achado[] {
  const achados: Achado[] = [];
  const sobrepoe = (inicio: number, fim: number) =>
    achados.some((a) => inicio < a.fim && fim > a.inicio);

  // Pix primeiro: um payload Pix contém trechos que pareceriam CPF/CNPJ.
  for (const pix of encontrarPix(linha)) {
    const decodificado = decodificarPix(pix.payload);
    if (!decodificado) continue;
    achados.push({ tipo: 'pix', inicio: pix.inicio, fim: pix.fim, texto: pix.payload, valido: decodificado.crcValido });
  }

  for (const { tipo, regex, soSeValido } of PADROES) {
    for (const m of linha.matchAll(regex)) {
      const inicio = m.index!;
      const fim = inicio + m[0].length;
      if (sobrepoe(inicio, fim)) continue;
      const valido = tipo === 'cpf' ? validarCpf(m[0]) : validarCnpj(m[0]);
      if (soSeValido && !valido) continue;
      achados.push({ tipo, inicio, fim, texto: m[0], valido });
    }
  }

  // Telefones por último: CPF/CNPJ formatados têm prioridade.
  for (const t of encontrarTelefones(linha)) {
    if (sobrepoe(t.inicio, t.fim)) continue;
    achados.push({ tipo: 'telefone', inicio: t.inicio, fim: t.fim, texto: t.texto, valido: t.info.dddValido, telefone: t.info });
  }
  return achados.sort((a, b) => a.inicio - b.inicio);
}

export function detectarNaPosicao(linha: string, posicao: number): Achado | undefined {
  return detectarTodos(linha).find((a) => posicao >= a.inicio && posicao <= a.fim);
}
