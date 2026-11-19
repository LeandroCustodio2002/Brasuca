import * as vscode from 'vscode';
import { Achado, detectarTodos } from './core/detectar';
import { cnpjEhAlfanumerico } from './core/cnpj';
import { decodificarPix } from './core/pix';

/** Linhas maiores que isso (código minificado, dumps) não são varridas. */
const TAMANHO_MAXIMO_LINHA = 10_000;
const ATRASO_MS = 150;

type Estilo = 'valido' | 'pix' | 'invalido';

/**
 * Etiqueta desenhada depois do valor, com cara de inlay hint (pílula com o fundo
 * nativo das dicas) mas colorida com as cores da extensão, que seguem o tema.
 */
function criarEstilo(estilo: Estilo): vscode.TextEditorDecorationType {
  const cor = new vscode.ThemeColor(`brasuca.${estilo}`);
  return vscode.window.createTextEditorDecorationType({
    // O próprio valor ganha a cor (por cima do realce de sintaxe), igual à etiqueta.
    color: cor,
    after: {
      color: cor,
      backgroundColor: new vscode.ThemeColor('editorInlayHint.background'),
      margin: '0 0 0 0.5em',
      // O VS Code não expõe border-radius/padding nas etiquetas; este é o truque usado
      // por extensões como o Error Lens para injetar CSS no pseudo-elemento.
      textDecoration: 'none; border-radius: 4px; padding: 0 0.35em; font-size: 0.9em',
    },
    ...(estilo === 'invalido' && {
      textDecoration: 'underline wavy var(--vscode-brasuca-invalido)',
      overviewRulerColor: cor,
      overviewRulerLane: vscode.OverviewRulerLane.Right,
    }),
    rangeBehavior: vscode.DecorationRangeBehavior.ClosedClosed,
  });
}

function rotulo(a: Achado): { estilo: Estilo; texto: string } {
  const marca = a.valido ? '✓' : '✗';
  const estilo: Estilo = !a.valido ? 'invalido' : a.tipo === 'pix' ? 'pix' : 'valido';
  switch (a.tipo) {
    case 'cpf':
      return { estilo, texto: `CPF ${marca}` };
    case 'cnpj':
      return { estilo, texto: `${cnpjEhAlfanumerico(a.texto) ? 'CNPJ alfa' : 'CNPJ'} ${marca}` };
    case 'pix': {
      const pix = decodificarPix(a.texto)!;
      if (!pix.crcValido) return { estilo, texto: `Pix · CRC ${marca}` };
      const valor = pix.valor
        ? `R$ ${Number(pix.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
        : 'valor livre';
      return { estilo, texto: `Pix · ${valor} ${marca}` };
    }
  }
}

export function registrarDestaque(context: vscode.ExtensionContext): void {
  const tipos: Record<Estilo, vscode.TextEditorDecorationType> = {
    valido: criarEstilo('valido'),
    pix: criarEstilo('pix'),
    invalido: criarEstilo('invalido'),
  };
  context.subscriptions.push(...Object.values(tipos));

  const habilitado = () =>
    vscode.workspace.getConfiguration('brasuca').get<boolean>('destaque.habilitado', true);

  const atualizar = (editor: vscode.TextEditor) => {
    const marcas: Record<Estilo, vscode.DecorationOptions[]> = { valido: [], pix: [], invalido: [] };
    const doc = editor.document;
    if (habilitado() && ['file', 'untitled'].includes(doc.uri.scheme)) {
      for (let n = 0; n < doc.lineCount; n++) {
        const linha = doc.lineAt(n).text;
        if (linha.length > TAMANHO_MAXIMO_LINHA) continue;
        for (const achado of detectarTodos(linha)) {
          const { estilo, texto } = rotulo(achado);
          marcas[estilo].push({
            range: new vscode.Range(n, achado.inicio, n, achado.fim),
            renderOptions: { after: { contentText: texto } },
          });
        }
      }
    }
    for (const e of Object.keys(tipos) as Estilo[]) editor.setDecorations(tipos[e], marcas[e]);
  };

  const pendentes = new Map<vscode.TextDocument, NodeJS.Timeout>();
  const agendar = (doc: vscode.TextDocument) => {
    clearTimeout(pendentes.get(doc));
    pendentes.set(
      doc,
      setTimeout(() => {
        pendentes.delete(doc);
        for (const ed of vscode.window.visibleTextEditors) if (ed.document === doc) atualizar(ed);
      }, ATRASO_MS),
    );
  };
  const atualizarTudo = () => vscode.window.visibleTextEditors.forEach(atualizar);

  context.subscriptions.push(
    vscode.window.onDidChangeVisibleTextEditors(atualizarTudo),
    vscode.workspace.onDidChangeTextDocument((e) => agendar(e.document)),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('brasuca.destaque')) atualizarTudo();
    }),
    { dispose: () => pendentes.forEach(clearTimeout) },
  );
  atualizarTudo();
}
