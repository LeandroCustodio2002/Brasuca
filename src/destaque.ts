import * as vscode from 'vscode';
import { Achado, detectarTodos } from './core/detectar';
import { cnpjEhAlfanumerico, formatarCnpj } from './core/cnpj';
import { formatarCpf } from './core/cpf';
import { decodificarPix } from './core/pix';

/** Linhas maiores que isso (código minificado, dumps) não são varridas. */
const TAMANHO_MAXIMO_LINHA = 10_000;
const ATRASO_MS = 150;
const SELETOR: vscode.DocumentSelector = [{ scheme: 'file' }, { scheme: 'untitled' }];

function habilitado(): boolean {
  return vscode.workspace.getConfiguration('brasuca').get<boolean>('destaque.habilitado', true);
}

function* achadosNasLinhas(doc: vscode.TextDocument, de: number, ate: number) {
  for (let n = de; n <= ate && n < doc.lineCount; n++) {
    const texto = doc.lineAt(n).text;
    if (texto.length > TAMANHO_MAXIMO_LINHA) continue;
    for (const achado of detectarTodos(texto)) yield { linha: n, achado };
  }
}

/** Texto da etiqueta, o que o clique copia e a dica ao passar o mouse. */
function etiqueta(a: Achado): { texto: string; copiar?: string; dica: string } {
  const marca = a.valido ? '✓' : '✗';
  switch (a.tipo) {
    case 'cpf':
      return a.valido
        ? { texto: `CPF ${marca}`, copiar: formatarCpf(a.texto), dica: 'CPF válido · clique para copiar formatado' }
        : { texto: `CPF ${marca}`, dica: 'CPF com dígito verificador inválido' };
    case 'cnpj': {
      const nome = cnpjEhAlfanumerico(a.texto) ? 'CNPJ alfa' : 'CNPJ';
      return a.valido
        ? { texto: `${nome} ${marca}`, copiar: formatarCnpj(a.texto), dica: `${nome} válido · clique para copiar formatado` }
        : { texto: `${nome} ${marca}`, dica: `${nome} com dígito verificador inválido` };
    }
    case 'pix': {
      const pix = decodificarPix(a.texto)!;
      const valor = pix.valor
        ? `R$ ${Number(pix.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
        : 'valor livre';
      return pix.crcValido
        ? { texto: `Pix · ${valor} ${marca}`, copiar: pix.payload, dica: `Pix ${pix.tipo.toLowerCase()} para ${pix.nome ?? '?'} · clique para copiar` }
        : {
            texto: `Pix · CRC ${marca}`,
            copiar: pix.payload.slice(0, -4) + pix.crcCalculado,
            dica: `CRC inválido (esperado ${pix.crcCalculado}) · clique para copiar corrigido`,
          };
    }
  }
}

export function registrarDestaque(context: vscode.ExtensionContext, comandoCopiar: string): void {
  // Etiquetas nativas (inlay hints) depois do valor.
  const mudouEtiquetas = new vscode.EventEmitter<void>();
  context.subscriptions.push(
    mudouEtiquetas,
    vscode.languages.registerInlayHintsProvider(SELETOR, {
      onDidChangeInlayHints: mudouEtiquetas.event,
      provideInlayHints(doc, range) {
        if (!habilitado()) return [];
        const dicas: vscode.InlayHint[] = [];
        for (const { linha, achado } of achadosNasLinhas(doc, range.start.line, range.end.line)) {
          const { texto, copiar, dica } = etiqueta(achado);
          const parte = new vscode.InlayHintLabelPart(texto);
          parte.tooltip = dica;
          if (copiar) parte.command = { title: 'Copiar', command: comandoCopiar, arguments: [copiar] };
          const hint = new vscode.InlayHint(new vscode.Position(linha, achado.fim), [parte]);
          hint.paddingLeft = true;
          dicas.push(hint);
        }
        return dicas;
      },
    }),
  );

  // Sublinhado ondulado vermelho só nos inválidos.
  const invalido = vscode.window.createTextEditorDecorationType({
    textDecoration: 'underline wavy #F85149',
    overviewRulerColor: '#F85149',
    overviewRulerLane: vscode.OverviewRulerLane.Right,
  });
  context.subscriptions.push(invalido);

  const sublinhar = (editor: vscode.TextEditor) => {
    const ranges: vscode.Range[] = [];
    const doc = editor.document;
    if (habilitado() && ['file', 'untitled'].includes(doc.uri.scheme)) {
      for (const { linha, achado } of achadosNasLinhas(doc, 0, doc.lineCount - 1)) {
        if (!achado.valido) ranges.push(new vscode.Range(linha, achado.inicio, linha, achado.fim));
      }
    }
    editor.setDecorations(invalido, ranges);
  };

  const pendentes = new Map<vscode.TextDocument, NodeJS.Timeout>();
  const agendar = (doc: vscode.TextDocument) => {
    clearTimeout(pendentes.get(doc));
    pendentes.set(
      doc,
      setTimeout(() => {
        pendentes.delete(doc);
        for (const ed of vscode.window.visibleTextEditors) if (ed.document === doc) sublinhar(ed);
      }, ATRASO_MS),
    );
  };
  const atualizarTudo = () => vscode.window.visibleTextEditors.forEach(sublinhar);

  context.subscriptions.push(
    vscode.window.onDidChangeVisibleTextEditors(atualizarTudo),
    vscode.workspace.onDidChangeTextDocument((e) => agendar(e.document)),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('brasuca.destaque')) {
        atualizarTudo();
        mudouEtiquetas.fire();
      }
    }),
    { dispose: () => pendentes.forEach(clearTimeout) },
  );
  atualizarTudo();
}
