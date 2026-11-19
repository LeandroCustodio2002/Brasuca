/**
 * Decodificador de Pix copia-e-cola (BR Code, padrão EMV® QRCPS-MPM).
 * Cada campo é TLV: ID (2 dígitos) + tamanho (2 dígitos) + valor.
 * O CRC16 (CCITT-FALSE) do campo 63 cobre todo o payload até "6304", inclusive.
 */

export interface CampoTLV {
  id: string;
  valor: string;
}

export type TipoChave = 'CPF' | 'CNPJ' | 'E-mail' | 'Telefone' | 'Aleatória (EVP)' | 'Desconhecido';

export interface PixDecodificado {
  payload: string;
  tipo: 'Estático' | 'Dinâmico';
  chave?: string;
  tipoChave?: TipoChave;
  url?: string;
  infoAdicional?: string;
  valor?: string;
  nome?: string;
  cidade?: string;
  cep?: string;
  txid?: string;
  crcInformado: string;
  crcCalculado: string;
  crcValido: boolean;
}

const GUI_PIX = 'br.gov.bcb.pix';

export function crc16(texto: string): string {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(texto)) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Lê campos TLV a partir de `inicio` até achar o campo 63 (CRC) ou o fim do texto.
 * Retorna os campos e o índice logo após o último campo lido, ou `undefined` se a
 * estrutura for inválida.
 */
export function lerTLV(
  texto: string,
  inicio = 0,
  pararNoCrc = false,
): { campos: CampoTLV[]; fim: number } | undefined {
  const campos: CampoTLV[] = [];
  let i = inicio;
  while (i < texto.length) {
    const cabecalho = texto.slice(i, i + 4);
    if (!/^\d{4}$/.test(cabecalho)) break;
    const id = cabecalho.slice(0, 2);
    const tamanho = Number(cabecalho.slice(2));
    if (i + 4 + tamanho > texto.length) return undefined;
    campos.push({ id, valor: texto.slice(i + 4, i + 4 + tamanho) });
    i += 4 + tamanho;
    if (pararNoCrc && id === '63') break;
  }
  return campos.length ? { campos, fim: i } : undefined;
}

function sub(valor: string): Map<string, string> {
  const lido = lerTLV(valor);
  return new Map((lido?.campos ?? []).map((c) => [c.id, c.valor]));
}

export function tipoDaChave(chave: string): TipoChave {
  if (/^\d{11}$/.test(chave)) return 'CPF';
  if (/^[0-9A-Z]{12}\d{2}$/.test(chave)) return 'CNPJ';
  if (/^\+\d{10,15}$/.test(chave)) return 'Telefone';
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(chave)) return 'E-mail';
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(chave)) return 'Aleatória (EVP)';
  return 'Desconhecido';
}

/**
 * Procura um Pix copia-e-cola dentro de `texto`. Retorna o trecho e onde ele está.
 */
export function encontrarPix(texto: string): { inicio: number; fim: number; payload: string }[] {
  const achados: { inicio: number; fim: number; payload: string }[] = [];
  let busca = 0;
  while (true) {
    const inicio = texto.indexOf('000201', busca);
    if (inicio < 0) break;
    const lido = lerTLV(texto, inicio, true);
    const ultimo = lido?.campos[lido.campos.length - 1];
    if (lido && ultimo?.id === '63' && ultimo.valor.length === 4) {
      achados.push({ inicio, fim: lido.fim, payload: texto.slice(inicio, lido.fim) });
      busca = lido.fim;
    } else {
      busca = inicio + 1;
    }
  }
  return achados;
}

export function decodificarPix(payload: string): PixDecodificado | undefined {
  const lido = lerTLV(payload.trim(), 0, true);
  if (!lido) return undefined;
  const campos = new Map(lido.campos.map((c) => [c.id, c.valor]));
  if (campos.get('00') !== '01' || !campos.has('63')) return undefined;

  let conta: Map<string, string> | undefined;
  for (const { id, valor } of lido.campos) {
    const n = Number(id);
    if (n >= 26 && n <= 51) {
      const s = sub(valor);
      if (s.get('00')?.toLowerCase() === GUI_PIX) {
        conta = s;
        break;
      }
    }
  }
  if (!conta) return undefined;

  const texto = payload.trim().slice(0, lido.fim);
  const crcInformado = campos.get('63')!.toUpperCase();
  const crcCalculado = crc16(texto.slice(0, -4));
  const chave = conta.get('01');
  const url = conta.get('25');

  return {
    payload: texto,
    tipo: url || campos.get('01') === '12' ? 'Dinâmico' : 'Estático',
    chave,
    tipoChave: chave ? tipoDaChave(chave) : undefined,
    url,
    infoAdicional: conta.get('02'),
    valor: campos.get('54'),
    nome: campos.get('59'),
    cidade: campos.get('60'),
    cep: campos.get('61'),
    txid: campos.has('62') ? sub(campos.get('62')!).get('05') : undefined,
    crcInformado,
    crcCalculado,
    crcValido: crcInformado === crcCalculado,
  };
}

function tlv(id: string, valor: string): string {
  return `${id}${String(valor.length).padStart(2, '0')}${valor}`;
}

/** Monta um Pix estático copia-e-cola válido. */
export function montarPix(dados: {
  chave: string;
  nome: string;
  cidade: string;
  valor?: number;
  txid?: string;
  infoAdicional?: string;
}): string {
  const conta =
    tlv('00', GUI_PIX) +
    tlv('01', dados.chave) +
    (dados.infoAdicional ? tlv('02', dados.infoAdicional) : '');
  const semCrc =
    tlv('00', '01') +
    tlv('26', conta) +
    tlv('52', '0000') +
    tlv('53', '986') +
    (dados.valor !== undefined ? tlv('54', dados.valor.toFixed(2)) : '') +
    tlv('58', 'BR') +
    tlv('59', dados.nome.slice(0, 25)) +
    tlv('60', dados.cidade.slice(0, 15)) +
    tlv('62', tlv('05', dados.txid ?? '***')) +
    '6304';
  return semCrc + crc16(semCrc);
}
