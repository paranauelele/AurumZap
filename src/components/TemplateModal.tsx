import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  QuickReply,
  TEMPLATE_CATEGORIES,
  TemplateCategory,
  VARIABLE_TOKENS,
} from '../types';

interface TemplateModalProps {
  open: boolean;
  initialTemplate: Partial<QuickReply> | null;
  onSave: (data: {
    id?: string;
    title: string;
    tag: string;
    category: TemplateCategory;
    content: string;
  }) => void;
  onClose: () => void;
}

export function TemplateModal({
  open,
  initialTemplate,
  onSave,
  onClose,
}: TemplateModalProps) {
  const [title, setTitle] = useState('');
  const [tag, setTag] = useState('');
  const [category, setCategory] = useState<TemplateCategory>('Vendas');
  const [content, setContent] = useState('');
  const [error, setError] = useState<string | null>(null);

  const isEditing = Boolean(initialTemplate?.id);

  useEffect(() => {
    if (!open) return;
    setTitle(initialTemplate?.title ?? '');
    setTag(initialTemplate?.tag ?? '');
    setCategory(initialTemplate?.category ?? 'Vendas');
    setContent(initialTemplate?.content ?? '');
    setError(null);
  }, [open, initialTemplate]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanContent = content.trim();

    if (!cleanTitle) {
      setError('Dê um título curto para identificar esta resposta rápida.');
      return;
    }
    if (!cleanContent) {
      setError('Digite o texto da mensagem antes de salvar.');
      return;
    }

    onSave({
      id: initialTemplate?.id,
      title: cleanTitle,
      tag: tag.trim(),
      category,
      content,
    });
    onClose();
  };

  const insertToken = (tokenKey: string) => {
    setContent((prev) => `${prev}${prev && !prev.endsWith(' ') && !prev.endsWith('\n') ? ' ' : ''}{${tokenKey}}`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="template-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="glass-panel-gold flex max-h-[92dvh] w-full max-w-xl flex-col rounded-t-3xl shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4 sm:px-6">
          <h2
            id="template-modal-title"
            className="font-display text-lg font-semibold text-zinc-100 sm:text-xl"
          >
            {isEditing ? 'Editar resposta rápida' : 'Nova resposta rápida'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar editor"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-5 sm:px-6">
          <div className="space-y-4">
            <div>
              <label
                htmlFor="tpl-title"
                className="mb-1.5 block text-xs font-medium text-zinc-300"
              >
                Título *
              </label>
              <input
                id="tpl-title"
                type="text"
                maxLength={80}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Ex.: Confirmação de Pix"
                className="glass-input min-h-[44px] w-full rounded-xl px-3.5 text-sm text-zinc-100 placeholder:text-zinc-500"
                autoFocus
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="tpl-category"
                  className="mb-1.5 block text-xs font-medium text-zinc-300"
                >
                  Categoria
                </label>
                <select
                  id="tpl-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as TemplateCategory)}
                  className="glass-input min-h-[44px] w-full rounded-xl px-3.5 text-sm text-zinc-100"
                >
                  {TEMPLATE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} className="bg-[#121216] text-zinc-100">
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="tpl-tag"
                  className="mb-1.5 block text-xs font-medium text-zinc-300"
                >
                  Etiqueta (opcional)
                </label>
                <input
                  id="tpl-tag"
                  type="text"
                  maxLength={40}
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  placeholder="Ex.: pagamento, pix, urgente"
                  className="glass-input min-h-[44px] w-full rounded-xl px-3.5 text-sm text-zinc-100 placeholder:text-zinc-500"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="tpl-content"
                  className="text-xs font-medium text-zinc-300"
                >
                  Mensagem *
                </label>
                <span className="font-mono text-[11px] tabular-nums text-zinc-500">
                  {content.length}/4000
                </span>
              </div>
              <textarea
                id="tpl-content"
                rows={6}
                maxLength={4000}
                value={content}
                onChange={(e) => {
                  setContent(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Use *negrito*, _itálico_, ~tachado~ e variáveis como {nome} ou {valor}."
                className="glass-input w-full resize-y rounded-xl px-3.5 py-3 text-sm leading-relaxed text-zinc-100 placeholder:text-zinc-500"
              />
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs text-zinc-500">Inserir variável:</span>
                {VARIABLE_TOKENS.map((tok) => (
                  <button
                    key={tok.key}
                    type="button"
                    onClick={() => insertToken(tok.key)}
                    className="cursor-pointer rounded-lg border border-white/[0.08] bg-white/[0.03] px-2 py-1 font-mono text-[11px] text-[#E8D48B] transition-colors hover:border-[#D4AF37]/40 hover:bg-[#D4AF37]/10"
                  >
                    {`{${tok.key}}`}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                {error}
              </p>
            )}
          </div>

          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="btn-ghost min-h-[44px] cursor-pointer rounded-xl px-5 py-2 text-sm font-medium"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-gold min-h-[44px] cursor-pointer rounded-xl px-6 py-2 text-sm font-semibold"
            >
              {isEditing ? 'Salvar alterações' : 'Salvar resposta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
