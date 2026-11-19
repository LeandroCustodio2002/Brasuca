/** DDDs em uso no Brasil (Anatel): sigla da UF, nome do estado e principal região atendida. */
const ESTADOS: Record<string, string> = {
  AC: 'Acre', AL: 'Alagoas', AM: 'Amazonas', AP: 'Amapá', BA: 'Bahia', CE: 'Ceará',
  DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MG: 'Minas Gerais',
  MS: 'Mato Grosso do Sul', MT: 'Mato Grosso', PA: 'Pará', PB: 'Paraíba', PE: 'Pernambuco',
  PI: 'Piauí', PR: 'Paraná', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RO: 'Rondônia',
  RR: 'Roraima', RS: 'Rio Grande do Sul', SC: 'Santa Catarina', SE: 'Sergipe', SP: 'São Paulo',
  TO: 'Tocantins',
};

const DDDS: Record<string, [uf: string, regiao: string]> = {
  '11': ['SP', 'São Paulo e região metropolitana'],
  '12': ['SP', 'São José dos Campos e Vale do Paraíba'],
  '13': ['SP', 'Santos e Baixada Santista'],
  '14': ['SP', 'Bauru, Marília e Jaú'],
  '15': ['SP', 'Sorocaba e região'],
  '16': ['SP', 'Ribeirão Preto, São Carlos e Araraquara'],
  '17': ['SP', 'São José do Rio Preto e região'],
  '18': ['SP', 'Presidente Prudente e Araçatuba'],
  '19': ['SP', 'Campinas e Piracicaba'],
  '21': ['RJ', 'Rio de Janeiro e região metropolitana'],
  '22': ['RJ', 'Campos dos Goytacazes e Região dos Lagos'],
  '24': ['RJ', 'Volta Redonda e Petrópolis'],
  '27': ['ES', 'Vitória e região metropolitana'],
  '28': ['ES', 'Cachoeiro de Itapemirim e sul do estado'],
  '31': ['MG', 'Belo Horizonte e região metropolitana'],
  '32': ['MG', 'Juiz de Fora e Zona da Mata'],
  '33': ['MG', 'Governador Valadares e Vale do Rio Doce'],
  '34': ['MG', 'Uberlândia, Uberaba e Triângulo Mineiro'],
  '35': ['MG', 'Poços de Caldas, Pouso Alegre e Varginha'],
  '37': ['MG', 'Divinópolis e centro-oeste mineiro'],
  '38': ['MG', 'Montes Claros e norte de Minas'],
  '41': ['PR', 'Curitiba e região metropolitana'],
  '42': ['PR', 'Ponta Grossa e Campos Gerais'],
  '43': ['PR', 'Londrina e norte do Paraná'],
  '44': ['PR', 'Maringá e noroeste do Paraná'],
  '45': ['PR', 'Cascavel e Foz do Iguaçu'],
  '46': ['PR', 'Francisco Beltrão e Pato Branco'],
  '47': ['SC', 'Joinville, Blumenau e Itajaí'],
  '48': ['SC', 'Florianópolis e região'],
  '49': ['SC', 'Chapecó, Lages e oeste catarinense'],
  '51': ['RS', 'Porto Alegre e região metropolitana'],
  '53': ['RS', 'Pelotas e sul do estado'],
  '54': ['RS', 'Caxias do Sul e Serra Gaúcha'],
  '55': ['RS', 'Santa Maria e noroeste gaúcho'],
  '61': ['DF', 'Brasília e entorno'],
  '62': ['GO', 'Goiânia e região'],
  '63': ['TO', 'Palmas e todo o estado'],
  '64': ['GO', 'Rio Verde e sudoeste goiano'],
  '65': ['MT', 'Cuiabá e região'],
  '66': ['MT', 'Rondonópolis, Sinop e interior'],
  '67': ['MS', 'Campo Grande e todo o estado'],
  '68': ['AC', 'Rio Branco e todo o estado'],
  '69': ['RO', 'Porto Velho e todo o estado'],
  '71': ['BA', 'Salvador e região metropolitana'],
  '73': ['BA', 'Ilhéus, Itabuna e sul da Bahia'],
  '74': ['BA', 'Juazeiro e norte da Bahia'],
  '75': ['BA', 'Feira de Santana e Recôncavo'],
  '77': ['BA', 'Vitória da Conquista e oeste baiano'],
  '79': ['SE', 'Aracaju e todo o estado'],
  '81': ['PE', 'Recife e região metropolitana'],
  '82': ['AL', 'Maceió e todo o estado'],
  '83': ['PB', 'João Pessoa e todo o estado'],
  '84': ['RN', 'Natal e todo o estado'],
  '85': ['CE', 'Fortaleza e região metropolitana'],
  '86': ['PI', 'Teresina e norte do Piauí'],
  '87': ['PE', 'Petrolina e sertão pernambucano'],
  '88': ['CE', 'Juazeiro do Norte, Sobral e interior'],
  '89': ['PI', 'Picos, Floriano e sul do Piauí'],
  '91': ['PA', 'Belém e região metropolitana'],
  '92': ['AM', 'Manaus e região'],
  '93': ['PA', 'Santarém e oeste do Pará'],
  '94': ['PA', 'Marabá e sudeste do Pará'],
  '95': ['RR', 'Boa Vista e todo o estado'],
  '96': ['AP', 'Macapá e todo o estado'],
  '97': ['AM', 'interior do Amazonas'],
  '98': ['MA', 'São Luís e norte do Maranhão'],
  '99': ['MA', 'Imperatriz e sul do Maranhão'],
};

export interface InfoTelefone {
  /** Dígitos sem DDD (8 ou 9). */
  numero: string;
  ddd?: string;
  uf?: string;
  estado?: string;
  regiao?: string;
  celular: boolean;
  /** Tem DDD e ele existe (ou não tem DDD). */
  dddValido: boolean;
}

export function infoDdd(ddd: string): { uf: string; estado: string; regiao: string } | undefined {
  const achado = DDDS[ddd];
  return achado && { uf: achado[0], estado: ESTADOS[achado[0]], regiao: achado[1] };
}

export function analisarTelefone(ddd: string | undefined, numero: string): InfoTelefone {
  const celular = numero.length === 9;
  if (!ddd) return { numero, celular, dddValido: true };
  const info = infoDdd(ddd);
  return { numero, ddd, celular, dddValido: !!info, ...info };
}

export function formatarTelefone(t: InfoTelefone): string {
  const n = t.celular ? `${t.numero.slice(0, 5)}-${t.numero.slice(5)}` : `${t.numero.slice(0, 4)}-${t.numero.slice(4)}`;
  return t.ddd ? `+55 (${t.ddd}) ${n}` : n;
}

/** Formato E.164 (+5511912345678), só quando há DDD. */
export function e164(t: InfoTelefone): string | undefined {
  return t.ddd ? `+55${t.ddd}${t.numero}` : undefined;
}

export interface TelefoneEncontrado {
  inicio: number;
  fim: number;
  texto: string;
  info: InfoTelefone;
}

/**
 * Formatos reconhecidos:
 *  +5511912345678 · +55 11 91234-5678 · +55 (11) 91234-5678
 *  (11) 91234-5678 · (11) 3456-7890 · 11 91234-5678 · 11 3456-7890
 *  91234-5678 (celular sem DDD)
 * Só dígitos sem +55 (11912345678) não é reconhecido: confunde com CPF e IDs.
 */
const COM_DDD =
  /(?<![\w+(])(\+55\s?)?(?:\((\d{2})\)|(\d{2}))([\s-]?)(9\d{4}|[2-5]\d{3})([\s-]?)(\d{4})(?![\w-])/g;
const CELULAR_SEM_DDD = /(?<![\w+()\-.\/])(9\d{4})-(\d{4})(?![\w-])/g;

export function encontrarTelefones(linha: string): TelefoneEncontrado[] {
  const achados: TelefoneEncontrado[] = [];
  for (const m of linha.matchAll(COM_DDD)) {
    const [texto, mais55, dddParenteses, dddSolto, sep1, parte1, sep2, parte2] = m;
    const ddd = dddParenteses ?? dddSolto;
    const forte = !!mais55 || !!dddParenteses;
    // Sem +55 e sem parênteses, exige separadores ("11 91234-5678") e DDD que exista,
    // para não pegar qualquer sequência de dígitos.
    if (!forte && (!sep1 || !infoDdd(ddd))) continue;
    if (!forte && !sep2 && sep1 !== ' ') continue;
    achados.push({ inicio: m.index!, fim: m.index! + texto.length, texto, info: analisarTelefone(ddd, parte1 + parte2) });
  }
  for (const m of linha.matchAll(CELULAR_SEM_DDD)) {
    const inicio = m.index!;
    const fim = inicio + m[0].length;
    if (achados.some((a) => inicio < a.fim && fim > a.inicio)) continue;
    achados.push({ inicio, fim, texto: m[0], info: analisarTelefone(undefined, m[1] + m[2]) });
  }
  return achados.sort((a, b) => a.inicio - b.inicio);
}

/** Gera um celular com DDD real escolhido ao acaso (ex.: DDD 85, 9xxxx-xxxx). */
export function gerarCelular(aleatorio: () => number = Math.random): InfoTelefone {
  const ddds = Object.keys(DDDS);
  const ddd = ddds[Math.floor(aleatorio() * ddds.length)];
  const resto = Array.from({ length: 8 }, () => Math.floor(aleatorio() * 10)).join('');
  return analisarTelefone(ddd, `9${resto}`);
}
