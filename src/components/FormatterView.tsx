import { ReactNode, useMemo, useRef, useState } from 'react';
import {
  Bold,
  BookmarkPlus,
  Check,
  CheckCheck,
  Code,
  Copy,
  Italic,
  List,
  ListOrdered,
  Quote,
  RotateCcw,
  Send,
  Strikethrough,
  Terminal,
  Minus,
} from 'lucide-react';
import { FormatterState, VARIABLE_TOKENS } from '../types';
import {
  InlineToken,
  copyToClipboard,
  extractVariablesFromText,
  parseWhatsAppInline,
  resolveVariables,
} from '../utils/whatsapp';

interface FormatterViewProps {
  state: FormatterState;
  onChange: (next: Partial<FormatterState>) => void;
  onSendToGenerator: (text: string) => void;
  onSaveAsTemplate: (content: string) => void;
  onNotify: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

function renderInlineTokens(tokens: InlineToken[], keyPrefix: string): ReactNode[] {
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (token.type) {
      case 'bold':
        return (
          <strong key={key} className="font-semibold text-white">
            {renderInlineTokens(token.children, key)}
          </strong>
        );
      case 'italic':
        return (
          <em key={key} className="italic text-[#e9edef]">
            {renderInlineTokens(token.children, key)}
          </em>
        );
      case 'strike':
        return (
          <s key={key} className="line-through opacity-80">
            {renderInlineTokens(token.children, key)}
          </s>
        );
      case 'mono':
        return (
          <code
            key={key}
            className="rounded bg-black/35 px-1.5 py-0.5 font-mono text-[12.5px] text-[#f3e5ab]"
          >
            {token.value}
          </code>
        );
      case 'code':
        return (
          <code
            key={key}
            className="rounded bg-black/35 px-1 py-0.5 font-mono text-[12.5px] text-[#f3e5ab]"
          >
            {token.value}
          </code>
        );
      case 'variable':
        return (
          <span
            key={key}
            className="rounded bg-[#D4AF37]/20 px-1 font-mono text-[12.5px] text-[#F8E59A]"
          >
            {token.value}
          </span>
        );
      case 'url':
        return (
          <a
            key={key}
            href={token.value}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all text-[#53bdeb] underline underline-offset-2"
          >
            {token.value}
          </a>
        );
      case 'text':
      default:
        return <span key={key}>{token.value}</span>;
    }
  });
}

function SafeWhatsAppBubble({ text }: { text: string }) {
  const lines = text.split('\n');

  return (
    <div className="space-y-1 text-[14px] leading-[1.48] text-[#e9edef] break-words [overflow-wrap:anywhere]">
      {lines.map((line, index) => {
        if (!line.trim()) {
          return <div key={`empty-${index}`} className="h-2.5" aria-hidden="true" />;
        }

        // Quote line: > text
        if (line.startsWith('> ')) {
          return (
            <div
              key={`q-${index}`}
              className="rounded-md bg-black/20 px-2.5 py-1 text-[13.5px] text-[#d1d7db] ring-1 ring-[#D4AF37]/30"
            >
              {renderInlineTokens(parseWhatsAppInline(line.slice(2)), `ql-${index}`)}
            </div>
          );
        }

        // Bullet list line: - item or * item
        if (/^[-•]\s+/.test(line)) {
          return (
            <div key={`ul-${index}`} className="flex gap-2 pl-1">
              <span aria-hidden="true" className="text-[#F3C623]">•</span>
              <span className="flex-1">
                {renderInlineTokens(parseWhatsAppInline(line.replace(/^[-•]\s+/, '')), `ul-${index}`)}
              </span>
            </div>
          );
        }

        // Numbered list line: 1. item
        const olMatch = line.match(/^(\d+\.)\s+(.*)$/);
        if (olMatch) {
          return (
            <div key={`ol-${index}`} className="flex gap-2 pl-1">
              <span className="font-mono text-[13px] tabular-nums text-[#F3C623]">
                {olMatch[1]}
              </span>
              <span className="flex-1">
                {renderInlineTokens(parseWhatsAppInline(olMatch[2]), `ol-${index}`)}
              </span>
            </div>
          );
        }

        return (
          <p key={`p-${index}`}>
            {renderInlineTokens(parseWhatsAppInline(line), `p-${index}`)}
          </p>
        );
      })}
    </div>
  );
}

export function FormatterView({
  state,
  onChange,
  onSendToGenerator,
  onSaveAsTemplate,
  onNotify,
}: FormatterViewProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [copied, setCopied] = useState(false);

  const detectedVars = useMemo(
    () => extractVariablesFromText(state.rawText),
    [state.rawText]
  );

  const resolvedText = useMemo(
    () => resolveVariables(state.rawText, state.variables),
    [state.rawText, state.variables]
  );

  const previewTime = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date());
    } catch {
      return '14:30';
    }
  }, []);

  const applyWrap = (prefix: string, suffix: string, fallback: string) => {
    const el = textareaRef.current;
    const current = state.rawText;
    if (!el) {
      onChange({ rawText: `${current}${prefix}${fallback}${suffix}` });
      return;
    }

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = current.slice(start, end);
    const inner = selected || fallback;
    const next = `${current.slice(0, start)}${prefix}${inner}${suffix}${current.slice(end)}`;
    onChange({ rawText: next });

    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + prefix.length;
      const cursorEnd = cursorStart + inner.length;
      el.setSelectionRange(cursorStart, cursorEnd);
    });
  };

  const applyLinePrefix = (mode: 'bullet' | 'number' | 'quote') => {
    const el = textareaRef.current;
    const current = state.rawText;
    if (!el) return;

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = current.slice(start, end);

    let insertion = '';
    if (!selected) {
      insertion =
        mode === 'bullet'
          ? '\n- Item da lista'
          : mode === 'number'
            ? '\n1. Primeiro passo'
            : '\n> Observação importante';
    } else {
      const lines = selected.split('\n');
      insertion = lines
        .map((line, idx) => {
          if (!line.trim()) return line;
          if (mode === 'bullet') return `- ${line}`;
          if (mode === 'number') return `${idx + 1}. ${line}`;
          return `> ${line}`;
        })
        .join('\n');
    }

    const next = `${current.slice(0, start)}${insertion}${current.slice(end)}`;
    onChange({ rawText: next });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start, start + insertion.length);
    });
  };

  const insertSnippet = (snippet: string) => {
    const el = textareaRef.current;
    const current = state.rawText;
    if (!el) {
      onChange({ rawText: `${current}${snippet}` });
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const next = `${current.slice(0, start)}${snippet}${current.slice(end)}`;
    onChange({ rawText: next });
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleCopy = async () => {
    const target = state.resolveOnCopy ? resolvedText : state.rawText;
    if (!target.trim()) return;
    const ok = await copyToClipboard(target);
    if (ok) {
      setCopied(true);
      onNotify(
        state.resolveOnCopy
          ? 'Mensagem formatada copiada com variáveis aplicadas.'
          : 'Texto original com marcações copiado.',
        'success'
      );
      window.setTimeout(() => setCopied(false), 1800);
    } else {
      onNotify('Não foi possível copiar automaticamente.', 'error');
    }
  };

  const handleVariableChange = (key: string, value: string) => {
    onChange({
      variables: {
        ...state.variables,
        [key]: value,
      },
    });
  };

  const outputForActions = state.resolveOnCopy ? resolvedText : state.rawText;

  return (
    <section
      aria-labelledby="formatter-heading"
      className="relative isolate mx-auto w-full max-w-5xl space-y-7 py-1 sm:py-2"
    >
      {/* Subtle diffused golden aura behind central workspace */}
      <div
        aria-hidden="true"
        className="gold-aura pointer-events-none absolute -inset-x-6 -inset-y-6 -z-10 rounded-[40px] opacity-90 sm:-inset-x-10"
      />

      <div className="mx-auto max-w-2xl text-center">
        <h1
          id="formatter-heading"
          className="font-display text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl"
        >
          Formatador de mensagens
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-zinc-400">
          Selecione um trecho para aplicar negrito, itálico, listas ou código. Preencha variáveis dinâmicas e visualize no balão em tempo real.
        </p>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Left: Editor & Formatting Controls */}
        <div className="glass-panel flex flex-col rounded-2xl p-5 sm:p-7 lg:col-span-7">
          {/* Toolbar */}
          <div
            role="toolbar"
            aria-label="Ferramentas de formatação do WhatsApp"
            className="flex flex-wrap items-center gap-1.5 border-b border-white/[0.07] pb-4"
          >
            <button
              type="button"
              onClick={() => applyWrap('*', '*', 'destaque')}
              title="Negrito (*texto*)"
              aria-label="Negrito"
              className="btn-ghost inline-flex h-10 min-w-[40px] cursor-pointer items-center justify-center rounded-xl px-2.5 text-xs font-medium"
            >
              <Bold className="h-4 w-4 text-[#E8D48B]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => applyWrap('_', '_', 'itálico')}
              title="Itálico (_texto_)"
              aria-label="Itálico"
              className="btn-ghost inline-flex h-10 min-w-[40px] cursor-pointer items-center justify-center rounded-xl px-2.5 text-xs font-medium"
            >
              <Italic className="h-4 w-4 text-[#E8D48B]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => applyWrap('~', '~', 'tachado')}
              title="Tachado (~texto~)"
              aria-label="Tachado"
              className="btn-ghost inline-flex h-10 min-w-[40px] cursor-pointer items-center justify-center rounded-xl px-2.5 text-xs font-medium"
            >
              <Strikethrough className="h-4 w-4 text-[#E8D48B]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => applyWrap('```', '```', 'texto')}
              title="Monoespaçado (```texto```)"
              aria-label="Monoespaçado"
              className="btn-ghost inline-flex h-10 min-w-[40px] cursor-pointer items-center justify-center rounded-xl px-2.5 text-xs font-medium"
            >
              <Terminal className="h-4 w-4 text-[#E8D48B]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => applyWrap('`', '`', 'codigo')}
              title="Código inline (`codigo`)"
              aria-label="Código inline"
              className="btn-ghost inline-flex h-10 min-w-[40px] cursor-pointer items-center justify-center rounded-xl px-2.5 text-xs font-medium"
            >
              <Code className="h-4 w-4 text-[#E8D48B]" aria-hidden="true" />
            </button>

            <span aria-hidden="true" className="mx-1 hidden h-6 w-px bg-white/10 sm:inline-block" />

            <button
              type="button"
              onClick={() => applyLinePrefix('bullet')}
              title="Lista com marcadores (- item)"
              aria-label="Lista com marcadores"
              className="btn-ghost inline-flex h-10 min-w-[40px] cursor-pointer items-center justify-center rounded-xl px-2.5 text-xs font-medium"
            >
              <List className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => applyLinePrefix('number')}
              title="Lista numerada (1. item)"
              aria-label="Lista numerada"
              className="btn-ghost inline-flex h-10 min-w-[40px] cursor-pointer items-center justify-center rounded-xl px-2.5 text-xs font-medium"
            >
              <ListOrdered className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => applyLinePrefix('quote')}
              title="Citação (> texto)"
              aria-label="Citação"
              className="btn-ghost inline-flex h-10 min-w-[40px] cursor-pointer items-center justify-center rounded-xl px-2.5 text-xs font-medium"
            >
              <Quote className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => insertSnippet('\n\n──────────\n\n')}
              title="Inserir separador visual"
              aria-label="Separador visual"
              className="btn-ghost inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-medium"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Divisor</span>
            </button>
          </div>

          {/* Textarea */}
          <div className="mt-4 flex-1">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <label htmlFor="fmt-textarea" className="font-medium text-zinc-300">
                Texto da mensagem
              </label>
              <span className="font-mono tabular-nums text-zinc-500">
                {resolvedText.length} caracteres · {resolvedText.split('\n').length} linhas
              </span>
            </div>
            <textarea
              ref={textareaRef}
              id="fmt-textarea"
              rows={8}
              maxLength={4000}
              value={state.rawText}
              onChange={(e) => onChange({ rawText: e.target.value })}
              placeholder="Escreva sua mensagem aqui ou clique nos botões acima..."
              className="glass-input w-full resize-y rounded-xl px-4 py-3 text-sm leading-relaxed text-zinc-100 placeholder:text-zinc-500"
            />
          </div>

          {/* Insert variable buttons */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs text-zinc-500">Variáveis:</span>
            {VARIABLE_TOKENS.map((tok) => (
              <button
                key={tok.key}
                type="button"
                onClick={() => insertSnippet(`{${tok.key}}`)}
                className="cursor-pointer rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 font-mono text-[11px] text-[#E8D48B] transition-colors hover:border-[#D4AF37]/45 hover:bg-[#D4AF37]/10"
              >
                {`{${tok.key}}`}
              </button>
            ))}
          </div>

          {/* Dynamic Variable Inputs (shown when variables exist in text) */}
          {detectedVars.length > 0 && (
            <div className="mt-5 border-t border-white/[0.07] pt-4">
              <p className="mb-3 text-xs font-medium text-zinc-300">
                Preencher variáveis detectadas
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {detectedVars.map((varKey) => {
                  const preset = VARIABLE_TOKENS.find((t) => t.key === varKey);
                  return (
                    <div key={varKey}>
                      <label
                        htmlFor={`var-${varKey}`}
                        className="mb-1 block font-mono text-[11px] text-[#E8D48B]"
                      >
                        {`{${varKey}}`}
                        {preset ? ` · ${preset.label}` : ''}
                      </label>
                      <input
                        id={`var-${varKey}`}
                        type="text"
                        value={state.variables[varKey] ?? ''}
                        onChange={(e) => handleVariableChange(varKey, e.target.value)}
                        placeholder={preset?.placeholder ?? `Valor para ${varKey}`}
                        className="glass-input min-h-[40px] w-full rounded-xl px-3 text-xs text-zinc-100 placeholder:text-zinc-600"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Action Footer */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={state.resolveOnCopy}
                onChange={(e) => onChange({ resolveOnCopy: e.target.checked })}
                className="h-4 w-4 rounded accent-[#D4AF37]"
              />
              Aplicar variáveis ao copiar/enviar
            </label>

            <button
              type="button"
              onClick={() => onChange({ rawText: '' })}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-zinc-400 transition-colors hover:text-zinc-200"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Limpar texto
            </button>
          </div>
        </div>

        {/* Right: Safe WhatsApp Bubble Preview */}
        <div className="glass-panel-gold flex flex-col justify-between rounded-2xl p-5 sm:p-7 lg:col-span-5">
          <div className="flex flex-1 flex-col">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-zinc-100">
                Prévia do balão
              </h2>
              <span className="text-xs text-zinc-500">Visualização segura</span>
            </div>

            <div className="wa-chat-surface flex min-h-[290px] max-h-[520px] flex-1 flex-col overflow-y-auto rounded-2xl border border-white/[0.06] p-4 sm:p-5">
              {resolvedText.trim() ? (
                <div className="ml-auto mt-auto w-full max-w-[94%] rounded-2xl rounded-tr-sm bg-[#005c4b] px-4 py-3 shadow-lg">
                  <SafeWhatsAppBubble text={resolvedText} />
                  <div className="mt-2 flex items-center justify-end gap-1 text-[10px] tabular-nums text-[#9ed2c6]">
                    <span>{previewTime}</span>
                    <CheckCheck className="h-3.5 w-3.5 text-[#53bdeb]" aria-hidden="true" />
                  </div>
                </div>
              ) : (
                <p className="my-auto py-12 text-center text-xs text-zinc-500">
                  Digite sua mensagem ao lado para visualizar o balão formatado.
                </p>
              )}
            </div>
          </div>

          <div className="mt-5 space-y-2.5 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!outputForActions.trim()}
              className="btn-gold inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Mensagem copiada
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  Copiar mensagem
                </>
              )}
            </button>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onSendToGenerator(outputForActions)}
                disabled={!outputForActions.trim()}
                className="btn-ghost inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium whitespace-nowrap"
              >
                <Send className="h-3.5 w-3.5 text-[#F3C623]" aria-hidden="true" />
                Levar ao wa.me
              </button>

              <button
                type="button"
                onClick={() => onSaveAsTemplate(state.rawText)}
                disabled={!state.rawText.trim()}
                className="btn-ghost inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium whitespace-nowrap"
              >
                <BookmarkPlus className="h-3.5 w-3.5 text-[#E8D48B]" aria-hidden="true" />
                Salvar template
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
