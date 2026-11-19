import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatarCpf, gerarCpf, regiaoFiscalCpf, validarCpf } from '../src/core/cpf';
import { cnpjEhAlfanumerico, estabelecimentoCnpj, formatarCnpj, gerarCnpj, validarCnpj } from '../src/core/cnpj';

test('CPF: válidos conhecidos, com e sem máscara', () => {
  assert.ok(validarCpf('529.982.247-25'));
  assert.ok(validarCpf('52998224725'));
  assert.ok(validarCpf('111.444.777-35'));
});

test('CPF: inválidos', () => {
  assert.ok(!validarCpf('529.982.247-24'));
  assert.ok(!validarCpf('111.111.111-11'));
  assert.ok(!validarCpf('123'));
  assert.ok(!validarCpf('5299822472A'));
});

test('CPF: formatação e região fiscal', () => {
  assert.equal(formatarCpf('52998224725'), '529.982.247-25');
  assert.equal(regiaoFiscalCpf('111.444.777-35'), 'ES e RJ');
});

test('CPF: gerados são sempre válidos', () => {
  for (let i = 0; i < 1000; i++) assert.ok(validarCpf(gerarCpf()));
});

test('CNPJ numérico: válidos e inválidos', () => {
  assert.ok(validarCnpj('11.222.333/0001-81'));
  assert.ok(validarCnpj('11222333000181'));
  assert.ok(!validarCnpj('11.222.333/0001-80'));
  assert.ok(!validarCnpj('00.000.000/0000-00'));
  assert.ok(!cnpjEhAlfanumerico('11222333000181'));
});

test('CNPJ alfanumérico: exemplo oficial da Receita (12.ABC.345/01DE-35)', () => {
  assert.ok(validarCnpj('12.ABC.345/01DE-35'));
  assert.ok(validarCnpj('12ABC34501DE35'));
  assert.ok(validarCnpj('12abc34501de35'));
  assert.ok(!validarCnpj('12.ABC.345/01DE-36'));
  assert.ok(cnpjEhAlfanumerico('12ABC34501DE35'));
  assert.equal(formatarCnpj('12abc34501de35'), '12.ABC.345/01DE-35');
});

test('CNPJ: DV nunca é letra', () => {
  assert.ok(!validarCnpj('12ABC34501DEA5'));
});

test('CNPJ: matriz/filial', () => {
  assert.equal(estabelecimentoCnpj('11.222.333/0001-81'), 'Matriz');
  assert.equal(estabelecimentoCnpj('12.ABC.345/01DE-35'), 'Filial 01DE');
});

test('CNPJ: gerados (numéricos e alfanuméricos) são sempre válidos', () => {
  for (let i = 0; i < 1000; i++) {
    const num = gerarCnpj();
    assert.ok(validarCnpj(num) && !cnpjEhAlfanumerico(num), num);
    const alfa = gerarCnpj({ alfanumerico: true });
    assert.ok(validarCnpj(alfa) && cnpjEhAlfanumerico(alfa), alfa);
  }
});
