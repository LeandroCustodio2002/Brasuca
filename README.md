# Brasuca 🇧🇷

**CPF, CNPJ (inclusive o novo alfanumérico), Pix e telefone direto no seu editor.** Funciona no VS Code, no Cursor e em qualquer editor baseado no VS Code.

<!-- TODO: GIF de 5 segundos mostrando o hover de um Pix e a geração de CNPJ alfanumérico -->

## O que faz

### Passe o mouse sobre um CPF ou CNPJ
- Diz se o documento é **válido** (dígito verificador).
- Mostra a **região fiscal** do CPF e se o CNPJ é **matriz ou filial**.
- Tem links para **copiar formatado** ou **só os dígitos**.
- Entende o **CNPJ alfanumérico** (`12.ABC.345/01DE-35`), o formato que a Receita Federal adotou em 2026.

### Passe o mouse sobre um Pix copia-e-cola
Decodifica o BR Code e mostra:

| Campo | Exemplo |
|---|---|
| Chave (e o tipo dela) | `123e4567-…` (Aleatória) |
| Valor | R$ 1.234,50 ou "livre" |
| Recebedor e cidade | Fulano de Tal · BRASILIA |
| TxID e mensagem | `PEDIDO123` |
| Estático ou dinâmico | URL da cobrança, se houver |
| **CRC** | ✅ válido ou ❌ inválido, com um link para copiar o payload corrigido |

### Telefones com a bandeira do estado
O DDD vira estado e região: `(11) 91234-5678` ganha a bandeira de São Paulo e a etiqueta `Cel · SP`.

- Reconhece `(11) 91234-5678`, `11 91234-5678`, `+55 11 91234-5678`, `+5511912345678` e `91234-5678` (sem DDD).
- Diz se é **celular ou fixo** e marca **DDD inexistente** em vermelho.
- No hover: bandeira, estado, região do DDD, cópia formatada ou no padrão `+55…` e um link para **abrir no WhatsApp**.

### Gere dados de teste válidos
Pela paleta (`Ctrl/Cmd+Shift+P` → "Brasuca") ou pelo menu do botão direito:

- **Gerar CPF válido**
- **Gerar CNPJ válido**
- **Gerar CNPJ alfanumérico válido**
- **Gerar celular** com DDD real aleatório (`+55 (85) 91234-5678`)
- **Formatar / remover formatação** do CPF ou CNPJ selecionado

Com vários cursores, cada um recebe um documento diferente.

## Configurações

| Configuração | Padrão | O que faz |
|---|---|---|
| `brasuca.hover.habilitado` | `true` | Liga ou desliga o hover |
| `brasuca.destaque.habilitado` | `true` | Liga ou desliga as etiquetas coloridas e as bandeiras |
| `brasuca.gerar.formatado` | `true` | Gera `123.456.789-09` em vez de `12345678909` |

Números de 11 ou 14 dígitos **sem máscara** só são reconhecidos quando são CPF ou CNPJ válidos, para não poluir timestamps e IDs. Telefone só com dígitos precisa do `+55` para ser reconhecido.

As cores das etiquetas seguem o tema e podem ser trocadas em `workbench.colorCustomizations` (`brasuca.valido`, `brasuca.pix`, `brasuca.telefone`, `brasuca.invalido`).

## Privacidade

Tudo roda localmente. Nenhum dado sai da sua máquina.

## Desenvolvimento

```bash
npm install
npm test        # compila e roda os testes
```

Aperte **F5** no VS Code ou no Cursor para abrir uma janela com a extensão carregada. O arquivo `exemplos/demo.md` tem valores prontos para testar o hover.

## Roadmap

- [ ] Boleto (linha digitável → banco, valor e vencimento)
- [ ] CEP e placa Mercosul
- [ ] Gerar Pix copia-e-cola de teste

Gostou? Deixe uma ⭐ no repositório. Isso ajuda muito!

## Licença

MIT. As bandeiras dos estados vêm do Wikimedia Commons (veja `bandeiras/FONTE.md`).
