import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crc16, decodificarPix, encontrarPix, montarPix } from '../src/core/pix';
import { detectarNaPosicao, detectarTodos } from '../src/core/detectar';

// Exemplo do Manual de Padrões para Iniciação do Pix (BCB).
const EXEMPLO_BCB =
  '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D';

test('CRC16: vetor padrão CCITT-FALSE', () => {
  assert.equal(crc16('123456789'), '29B1');
});

test('Pix: decodifica o exemplo do BCB', () => {
  const pix = decodificarPix(EXEMPLO_BCB)!;
  assert.ok(pix);
  assert.equal(pix.crcValido, true);
  assert.equal(pix.tipo, 'Estático');
  assert.equal(pix.chave, '123e4567-e12b-12d1-a456-426655440000');
  assert.equal(pix.tipoChave, 'Aleatória (EVP)');
  assert.equal(pix.nome, 'Fulano de Tal');
  assert.equal(pix.cidade, 'BRASILIA');
  assert.equal(pix.txid, '***');
  assert.equal(pix.valor, undefined);
});

test('Pix: detecta CRC errado', () => {
  const pix = decodificarPix(EXEMPLO_BCB.slice(0, -4) + 'FFFF')!;
  assert.equal(pix.crcValido, false);
  assert.equal(pix.crcCalculado, '1D3D');
});

test('Pix: montar e decodificar ida e volta', () => {
  const payload = montarPix({
    chave: '+5511999998888',
    nome: 'Loja do Zé',
    cidade: 'São Paulo',
    valor: 1234.5,
    txid: 'PEDIDO123',
    infoAdicional: 'Obrigado!',
  });
  const pix = decodificarPix(payload)!;
  assert.equal(pix.crcValido, true);
  assert.equal(pix.tipoChave, 'Telefone');
  assert.equal(pix.valor, '1234.50');
  assert.equal(pix.nome, 'Loja do Zé');
  assert.equal(pix.txid, 'PEDIDO123');
  assert.equal(pix.infoAdicional, 'Obrigado!');
});

test('Pix: dinâmico (URL no campo 25)', () => {
  const tlv = (id: string, v: string) => `${id}${String(v.length).padStart(2, '0')}${v}`;
  const conta = tlv('00', 'br.gov.bcb.pix') + tlv('25', 'pix.exemplo.com/qr/v2/abc123');
  const semCrc =
    tlv('00', '01') + tlv('01', '12') + tlv('26', conta) + tlv('52', '0000') + tlv('53', '986') +
    tlv('54', '1.00') + tlv('58', 'BR') + tlv('59', 'Teste') + tlv('60', 'SAO PAULO') +
    tlv('62', tlv('05', '***')) + '6304';
  const pix = decodificarPix(semCrc + crc16(semCrc))!;
  assert.equal(pix.tipo, 'Dinâmico');
  assert.equal(pix.url, 'pix.exemplo.com/qr/v2/abc123');
  assert.equal(pix.crcValido, true);
});

test('Pix: rejeita texto que não é Pix', () => {
  assert.equal(decodificarPix('olá mundo'), undefined);
  assert.equal(decodificarPix('000201'), undefined);
});

test('encontrarPix: acha o payload dentro de uma linha de código', () => {
  const linha = `const pix = "${EXEMPLO_BCB}";`;
  const [achado] = encontrarPix(linha);
  assert.equal(achado.payload, EXEMPLO_BCB);
  assert.equal(linha.slice(achado.inicio, achado.fim), EXEMPLO_BCB);
});

test('detectarNaPosicao: prioriza Pix sobre números internos', () => {
  const linha = `x = '${EXEMPLO_BCB}'`;
  const achado = detectarNaPosicao(linha, 30);
  assert.equal(achado?.tipo, 'pix');
});

test('detectarNaPosicao: CPF/CNPJ formatados aparecem mesmo inválidos', () => {
  assert.equal(detectarNaPosicao('cpf: "529.982.247-24"', 10)?.tipo, 'cpf');
  assert.equal(detectarNaPosicao('cnpj: "12.ABC.345/01DE-35"', 12)?.tipo, 'cnpj');
});

test('detectarNaPosicao: só dígitos aparecem apenas se válidos', () => {
  assert.equal(detectarNaPosicao('id = 52998224725', 8)?.tipo, 'cpf');
  assert.equal(detectarNaPosicao('ts = 17000000001', 8), undefined);
  assert.equal(detectarNaPosicao('cnpj = 11222333000181', 10)?.tipo, 'cnpj');
});

test('detectarNaPosicao: fora do documento retorna nada', () => {
  assert.equal(detectarNaPosicao('cpf: "529.982.247-25"   ', 0), undefined);
});

test('detectarTodos: acha tudo na linha, com status de validade', () => {
  const linha = `cpf=529.982.247-25 errado=529.982.247-24 cnpj=12ABC34501DE35 ts=17000000001 pix=${EXEMPLO_BCB}`;
  const achados = detectarTodos(linha).map((a) => `${a.tipo}:${a.valido}`);
  assert.deepEqual(achados, ['cpf:true', 'cpf:false', 'cnpj:true', 'pix:true']);
});

test('detectarTodos: CPF/CNPJ dentro do Pix não viram achados separados', () => {
  const pixComCpf = montarPix({ chave: '52998224725', nome: 'Fulano', cidade: 'Recife' });
  const achados = detectarTodos(`"${pixComCpf}"`);
  assert.equal(achados.length, 1);
  assert.equal(achados[0].tipo, 'pix');
});

test('detectarTodos: Pix com CRC errado vem marcado como inválido', () => {
  const [achado] = detectarTodos(EXEMPLO_BCB.slice(0, -4) + 'FFFF');
  assert.equal(achado.tipo, 'pix');
  assert.equal(achado.valido, false);
});
