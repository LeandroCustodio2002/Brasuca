import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e164, encontrarTelefones, formatarTelefone, infoDdd } from '../src/core/telefone';
import { detectarTodos } from '../src/core/detectar';

const unico = (linha: string) => {
  const achados = encontrarTelefones(linha);
  assert.equal(achados.length, 1, `esperava 1 telefone em: ${linha}`);
  return achados[0];
};

test('DDD: tabela cobre os 67 DDDs e identifica o estado', () => {
  assert.equal(infoDdd('11')?.uf, 'SP');
  assert.equal(infoDdd('21')?.estado, 'Rio de Janeiro');
  assert.equal(infoDdd('61')?.uf, 'DF');
  assert.equal(infoDdd('97')?.uf, 'AM');
  assert.equal(infoDdd('20'), undefined);
  let total = 0;
  for (let d = 11; d <= 99; d++) if (infoDdd(String(d))) total++;
  assert.equal(total, 67);
});

test('telefone: formatos com DDD', () => {
  for (const [linha, texto] of [
    ['tel: (11) 91234-5678', '(11) 91234-5678'],
    ['tel: (11)91234-5678', '(11)91234-5678'],
    ['tel: 11 91234-5678', '11 91234-5678'],
    ['tel: 11 912345678', '11 912345678'],
    ['tel: +55 11 91234-5678', '+55 11 91234-5678'],
    ['tel: +55 (11) 91234-5678', '+55 (11) 91234-5678'],
    ['tel: +5511912345678', '+5511912345678'],
    ['fixo: (21) 3456-7890', '(21) 3456-7890'],
  ]) {
    const t = unico(linha);
    assert.equal(t.texto, texto);
    assert.ok(t.info.dddValido);
  }
});

test('telefone: celular x fixo, estado e região', () => {
  const cel = unico('(11) 91234-5678').info;
  assert.equal(cel.celular, true);
  assert.equal(cel.uf, 'SP');
  assert.equal(cel.regiao, 'São Paulo e região metropolitana');
  const fixo = unico('(21) 3456-7890').info;
  assert.equal(fixo.celular, false);
  assert.equal(fixo.uf, 'RJ');
});

test('telefone: celular sem DDD', () => {
  const t = unico('ligue 91234-5678');
  assert.equal(t.info.ddd, undefined);
  assert.equal(t.info.celular, true);
  assert.equal(t.info.dddValido, true);
});

test('telefone: DDD inexistente só é marcado quando o formato é inequívoco', () => {
  const t = unico('(20) 91234-5678');
  assert.equal(t.info.dddValido, false);
  // Sem parênteses, "20" não é tratado como DDD: sobra só o celular, sem estado.
  const semDdd = unico('20 91234-5678');
  assert.equal(semDdd.texto, '91234-5678');
  assert.equal(semDdd.info.ddd, undefined);
});

test('telefone: não confunde com outras coisas', () => {
  for (const linha of [
    '11912345678', // só dígitos: pode ser CPF/ID
    'anos 2020-2024',
    'versão 1.2.3456-7890',
    'fixo sem DDD 3456-7890',
    'id=abc91234-5678',
    'uuid 123e4567-e89b-12d3-a456-426614174000',
  ]) {
    assert.equal(encontrarTelefones(linha).length, 0, linha);
  }
});

test('telefone: formatação e E.164', () => {
  const cel = unico('11 912345678').info;
  assert.equal(formatarTelefone(cel), '+55 (11) 91234-5678');
  assert.equal(e164(cel), '+5511912345678');
  const semDdd = unico('91234-5678').info;
  assert.equal(formatarTelefone(semDdd), '91234-5678');
  assert.equal(e164(semDdd), undefined);
});

test('detectarTodos: telefone convive com CPF e não invade CPF/CNPJ', () => {
  const linha = 'cpf 529.982.247-25 tel (11) 91234-5678 cnpj 11.222.333/0001-81';
  assert.deepEqual(
    detectarTodos(linha).map((a) => a.tipo),
    ['cpf', 'telefone', 'cnpj'],
  );
});

test('gerarCelular: sempre um celular válido, com DDD real, que o detector reconhece', async () => {
  const { gerarCelular } = await import('../src/core/telefone');
  for (let i = 0; i < 500; i++) {
    const t = gerarCelular();
    assert.ok(t.dddValido && t.celular && t.uf);
    const formatado = formatarTelefone(t);
    const [achado] = encontrarTelefones(formatado);
    assert.equal(achado?.texto, formatado);
    assert.equal(achado.info.uf, t.uf);
  }
});
