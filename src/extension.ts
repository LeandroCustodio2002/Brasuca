import * as vscode from 'vscode';
import { formatarCpf, gerarCpf, limparCpf, regiaoFiscalCpf, validarCpf } from './core/cpf';
import {
  cnpjEhAlfanumerico,
  estabelecimentoCnpj,
  formatarCnpj,
  gerarCnpj,
  limparCnpj,
  validarCnpj,
} from './core/cnpj';
import { decodificarPix, PixDecodificado } from './core/pix';
import { Achado, detectarNaPosicao } from './core/detectar';
import { registrarDestaque } from './destaque';
import { e164, formatarTelefone, gerarCelular, InfoTelefone } from './core/telefone';

const CMD_COPIAR = 'brasuca.copiar';
let raizExtensao: vscode.Uri;

export function activate(context: vscode.ExtensionContext): void {
  raizExtensao = context.extensionUri;
  registrarDestaque(context);
  context.subscriptions.push(
    vscode.languages.registerHoverProvider([{ scheme: 'file' }, { scheme: 'untitled' }], {
      provideHover(document, position) {
        if (!config().get<boolean>('hover.habilitado', true)) return;
        const linha = document.lineAt(position.line).text;
        const achado = detectarNaPosicao(linha, position.character);
        if (!achado) return;
        const conteudo = montarHover(achado);
        if (!conteudo) return;
        const range = new vscode.Range(position.line, achado.inicio, position.line, achado.fim);
        return new vscode.Hover(conteudo, range);
      },
    }),

    vscode.commands.registerCommand(CMD_COPIAR, async (texto: string) => {
      await vscode.env.clipboard.writeText(texto);
      vscode.window.setStatusBarMessage(`Brasuca: copiado ${texto}`, 2500);
    }),

    vscode.commands.registerCommand('brasuca.gerarCpf', () =>
      inserirEmCadaCursor(() => {
        const cpf = gerarCpf();
        return formatado() ? formatarCpf(cpf) : cpf;
      }),
    ),
    vscode.commands.registerCommand('brasuca.gerarCnpj', () =>
      inserirEmCadaCursor(() => {
        const cnpj = gerarCnpj();
        return formatado() ? formatarCnpj(cnpj) : cnpj;
      }),
    ),
    vscode.commands.registerCommand('brasuca.gerarCnpjAlfanumerico', () =>
      inserirEmCadaCursor(() => {
        const cnpj = gerarCnpj({ alfanumerico: true });
        return formatado() ? formatarCnpj(cnpj) : cnpj;
      }),
    ),

    vscode.commands.registerCommand('brasuca.gerarCelular', () =>
      inserirEmCadaCursor(() => {
        const t = gerarCelular();
        return formatado() ? formatarTelefone(t) : e164(t)!;
      }),
    ),

    vscode.commands.registerCommand('brasuca.alternarFormatacao', alternarFormatacao),
  );
}

export function deactivate(): void {}

function config() {
  return vscode.workspace.getConfiguration('brasuca');
}

function formatado(): boolean {
  return config().get<boolean>('gerar.formatado', true);
}

async function inserirEmCadaCursor(gerar: () => string): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    // Sem editor aberto: gera e copia, para funcionar a partir da paleta em qualquer lugar.
    const valor = gerar();
    await vscode.env.clipboard.writeText(valor);
    vscode.window.showInformationMessage(`Brasuca: ${valor} copiado para a área de transferência.`);
    return;
  }
  await editor.edit((edit) => {
    for (const selecao of editor.selections) edit.replace(selecao, gerar());
  });
}

async function alternarFormatacao(): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) return;
  let ignorados = 0;
  await editor.edit((edit) => {
    for (const selecao of editor.selections) {
      const original = editor.document.getText(selecao);
      const texto = original.trim();
      const temPontuacao = /[.\/\-]/.test(texto);
      let novo: string | undefined;
      if (validarCpf(texto)) {
        novo = temPontuacao ? limparCpf(texto) : formatarCpf(texto);
      } else if (validarCnpj(texto)) {
        novo = temPontuacao ? limparCnpj(texto) : formatarCnpj(texto);
      }
      if (novo === undefined) {
        ignorados++;
        continue;
      }
      edit.replace(selecao, original.replace(texto, novo));
    }
  });
  if (ignorados) {
    vscode.window.showWarningMessage(
      `Brasuca: ${ignorados} seleção(ões) não era(m) CPF ou CNPJ válido e ficou(aram) como estava(m).`,
    );
  }
}

function linkCopiar(rotulo: string, valor: string): string {
  const args = encodeURIComponent(JSON.stringify([valor]));
  return `[${rotulo}](command:${CMD_COPIAR}?${args} "Copiar ${valor}")`;
}

function novoMarkdown(): vscode.MarkdownString {
  const md = new vscode.MarkdownString();
  md.isTrusted = { enabledCommands: [CMD_COPIAR] };
  md.supportHtml = false;
  return md;
}

function status(valido: boolean): string {
  return valido ? '✅ válido' : '❌ dígito verificador inválido';
}

function montarHover(achado: Achado): vscode.MarkdownString | undefined {
  switch (achado.tipo) {
    case 'cpf':
      return hoverCpf(achado.texto);
    case 'cnpj':
      return hoverCnpj(achado.texto);
    case 'pix': {
      const pix = decodificarPix(achado.texto);
      return pix ? hoverPix(pix) : undefined;
    }
    case 'telefone':
      return hoverTelefone(achado.telefone!);
  }
}

function hoverCpf(texto: string): vscode.MarkdownString {
  const valido = validarCpf(texto);
  const md = novoMarkdown();
  md.appendMarkdown(`**Brasuca · CPF** — ${status(valido)}\n\n`);
  if (valido) {
    md.appendMarkdown(`Região fiscal: ${regiaoFiscalCpf(texto)}\n\n`);
    md.appendMarkdown(
      `${linkCopiar('Copiar formatado', formatarCpf(texto))} · ${linkCopiar('Copiar só dígitos', limparCpf(texto))}`,
    );
  }
  return md;
}

function hoverCnpj(texto: string): vscode.MarkdownString {
  const valido = validarCnpj(texto);
  const md = novoMarkdown();
  const tipo = cnpjEhAlfanumerico(texto) ? 'CNPJ alfanumérico' : 'CNPJ';
  md.appendMarkdown(`**Brasuca · ${tipo}** — ${status(valido)}\n\n`);
  if (valido) {
    md.appendMarkdown(`Estabelecimento: ${estabelecimentoCnpj(texto)}\n\n`);
    md.appendMarkdown(
      `${linkCopiar('Copiar formatado', formatarCnpj(texto))} · ${linkCopiar('Copiar sem formatação', limparCnpj(texto))}`,
    );
  }
  return md;
}

function escapar(texto: string): string {
  return texto.replace(/[\\`*_{}\[\]()#+\-.!|<>]/g, '\\$&');
}

function hoverPix(pix: PixDecodificado): vscode.MarkdownString {
  const md = novoMarkdown();
  const crc = pix.crcValido
    ? '✅ CRC válido'
    : `❌ CRC inválido (informado ${pix.crcInformado}, esperado ${pix.crcCalculado})`;
  md.appendMarkdown(`**Brasuca · Pix ${pix.tipo.toLowerCase()}** — ${crc}\n\n`);

  const linhas: [string, string | undefined][] = [
    ['Chave', pix.chave && `${pix.chave} (${pix.tipoChave})`],
    ['URL (cobrança)', pix.url],
    ['Valor', pix.valor ? `R$ ${Number(pix.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : 'livre (pagador digita)'],
    ['Recebedor', pix.nome],
    ['Cidade', pix.cidade],
    ['CEP', pix.cep],
    ['TxID', pix.txid],
    ['Mensagem', pix.infoAdicional],
  ];
  md.appendMarkdown('| Campo | Valor |\n|---|---|\n');
  for (const [campo, valor] of linhas) {
    if (valor) md.appendMarkdown(`| ${campo} | ${escapar(valor)} |\n`);
  }
  if (!pix.crcValido) {
    const corrigido = pix.payload.slice(0, -4) + pix.crcCalculado;
    md.appendMarkdown(`\n${linkCopiar('Copiar com CRC corrigido', corrigido)}`);
  }
  return md;
}

function hoverTelefone(t: InfoTelefone): vscode.MarkdownString {
  const md = novoMarkdown();
  const tipo = t.celular ? 'Celular' : 'Fixo';
  if (!t.dddValido) {
    md.appendMarkdown(`**Brasuca · Telefone** — ❌ DDD ${t.ddd} não existe\n\n`);
    return md;
  }
  md.appendMarkdown(`**Brasuca · ${tipo}**\n\n`);
  if (t.uf) {
    const bandeira = vscode.Uri.joinPath(raizExtensao, 'bandeiras', `${t.uf.toLowerCase()}.png`);
    md.appendMarkdown(`![Bandeira de ${t.estado}](${bandeira.toString()}|height=32)\n\n`);
    md.appendMarkdown(`**DDD ${t.ddd}** · ${t.estado} (${t.uf})  \n${t.regiao}\n\n`);
  } else {
    md.appendMarkdown('Sem DDD: não dá para saber o estado.\n\n');
  }
  const links = [linkCopiar('Copiar formatado', formatarTelefone(t))];
  const internacional = e164(t);
  if (internacional) links.push(linkCopiar('Copiar +55…', internacional));
  if (internacional && t.celular) links.push(`[Abrir no WhatsApp](https://wa.me/${internacional.slice(1)})`);
  md.appendMarkdown(links.join(' · '));
  return md;
}
