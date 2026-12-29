import { ChangeEvent, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Pencil,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
  Upload,
  CopyPlus,
} from 'lucide-react';
import { QuickReply, TEMPLATE_CATEGORIES, TemplateCategory } from '../types';
import { copyToClipboard, formatShortDate } from '../utils/whatsapp';
import { exportTemplatesJson, parseImportedTemplates } from '../utils/storage';

interface TemplatesViewProps {
  templates: QuickReply[];
  onCreateNew: () => void;
  onEdit: (template: QuickReply) => void;
  onDuplicate: (template: QuickReply) => void;
  onDelete: (id: string) => void;
  onImport: (items: QuickReply[], mode: 'merge' | 'replace') => void;
  onSendToGenerator: (content: string) => void;
  onSendToFormatter: (content: string) => void;
  onNotify: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

export function TemplatesView({
  templates,
  onCreateNew,
  onEdit,
  onDuplicate,
  onDelete,
  onImport,
  onSendToGenerator,
  onSendToFormatter,
  onNotify,
}: TemplatesViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Todas' | TemplateCategory>('Todas');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<QuickReply[] | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return templates.filter((tpl) => {
      const matchesCat =
        selectedCategory === 'Todas' || tpl.category === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        tpl.title.toLowerCase().includes(q) ||
        tpl.tag.toLowerCase().includes(q) ||
        tpl.content.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q)
      );
    });
  }, [templates, searchQuery, selectedCategory]);

  const handleCopy = async (tpl: QuickReply) => {
    const ok = await copyToClipboard(tpl.content);
    if (ok) {
      setCopiedId(tpl.id);
      onNotify(`"${tpl.title}" copiado.`, 'success');
      window.setTimeout(() => setCopiedId((prev) => (prev === tpl.id ? null : prev)), 1600);
    } else {
      onNotify('Não foi possível copiar esta resposta.', 'error');
    }
  };

  const handleExport = () => {
    if (templates.length === 0) {
      onNotify('Não há respostas para exportar.', 'info');
      return;
    }
    exportTemplatesJson(templates);
    onNotify(`${templates.length} resposta(s) exportada(s) em JSON.`, 'success');
  };

  const handleFileSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = parseImportedTemplates(text);
      if (result.error) {
        onNotify(result.error, 'error');
        return;
      }
      setPendingImport(result.templates);
    };
    reader.onerror = () => {
      onNotify('Erro ao ler o arquivo selecionado.', 'error');
    };
    reader.readAsText(file, 'utf-8');
  };

  return (
    <section aria-labelledby="templates-heading" className="space-y-6">
      {/* Header row with title + backup controls */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <h1
            id="templates-heading"
            className="font-display text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl"
          >
            Respostas rápidas
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
            Biblioteca pessoal salva automaticamente neste navegador ({templates.length}{' '}
            {templates.length === 1 ? 'item' : 'itens'}). Exporte ou importe em JSON quando quiser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileSelected}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-ghost inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium whitespace-nowrap"
          >
            <Upload className="h-4 w-4 text-[#E8D48B]" aria-hidden="true" />
            Importar JSON
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="btn-ghost inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium whitespace-nowrap"
          >
            <Download className="h-4 w-4 text-[#E8D48B]" aria-hidden="true" />
            Exportar JSON
          </button>
        </div>
      </div>

      {/* Inline import decision banner (no alert/confirm) */}
      {pendingImport && (
        <div className="glass-panel-gold flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-zinc-200">
            Arquivo validado com{' '}
            <strong className="font-mono tabular-nums text-[#F3C623]">
              {pendingImport.length}
            </strong>{' '}
            resposta(s). Deseja adicionar às existentes ou substituir sua biblioteca?
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onImport(pendingImport, 'merge');
                setPendingImport(null);
              }}
              className="btn-gold min-h-[40px] cursor-pointer rounded-xl px-3.5 text-xs font-semibold"
            >
              Mesclar
            </button>
            <button
              type="button"
              onClick={() => {
                onImport(pendingImport, 'replace');
                setPendingImport(null);
              }}
              className="btn-ghost min-h-[40px] cursor-pointer rounded-xl px-3.5 text-xs font-medium text-amber-200"
            >
              Substituir tudo
            </button>
            <button
              type="button"
              onClick={() => setPendingImport(null)}
              className="min-h-[40px] cursor-pointer px-2 text-xs text-zinc-400 hover:text-zinc-200"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Search & Category Filter */}
      <div className="glass-panel rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por título, etiqueta ou texto..."
              aria-label="Buscar respostas rápidas"
              className="glass-input min-h-[44px] w-full rounded-xl pl-10 pr-3.5 text-sm text-zinc-100 placeholder:text-zinc-500"
            />
          </div>

          {/* Interactive filter buttons */}
          <div
            role="group"
            aria-label="Filtrar por categoria"
            className="flex flex-wrap items-center gap-1 rounded-xl border border-white/[0.07] bg-[#09090B]/55 p-1"
          >
            {(['Todas', ...TEMPLATE_CATEGORIES] as const).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[34px] cursor-pointer rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#D4AF37]/20 text-[#F8E59A]'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Templates Grid */}
      {filtered.length === 0 ? (
        <div className="glass-panel flex flex-col items-center justify-center rounded-2xl px-6 py-16 text-center">
          <p className="font-display text-lg font-medium text-zinc-200">
            {templates.length === 0
              ? 'Sua biblioteca está vazia'
              : 'Nenhuma resposta encontrada'}
          </p>
          <p className="mt-1.5 max-w-md text-sm text-zinc-400">
            {templates.length === 0
              ? 'Crie sua primeira resposta rápida para agilizar atendimentos e orçamentos.'
              : 'Tente outro termo de busca ou volte para a categoria "Todas".'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            {searchQuery || selectedCategory !== 'Todas' ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('Todas');
                }}
                className="btn-ghost min-h-[44px] cursor-pointer rounded-xl px-4 text-sm font-medium"
              >
                Limpar filtros
              </button>
            ) : null}
            <button
              type="button"
              onClick={onCreateNew}
              className="btn-gold inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl px-5 text-sm font-semibold"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Criar resposta
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-x-6 lg:gap-y-7">
          {filtered.map((tpl) => {
            const isCopied = copiedId === tpl.id;
            const isConfirming = confirmDeleteId === tpl.id;
            return (
              <article
                key={tpl.id}
                className="glass-panel flex flex-col justify-between rounded-2xl p-5 transition-colors hover:border-[#D4AF37]/30"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-base font-semibold text-zinc-100">
                        {tpl.title}
                      </h2>
                      {/* Zero-pill static metadata */}
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
                        <span className="text-[#E8D48B]">{tpl.category}</span>
                        {tpl.tag && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{tpl.tag}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums text-zinc-500">
                          {formatShortDate(tpl.updatedAt)}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(tpl)}
                        title="Editar resposta"
                        aria-label={`Editar ${tpl.title}`}
                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-100"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicate(tpl)}
                        title="Duplicar resposta"
                        aria-label={`Duplicar ${tpl.title}`}
                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-100"
                      >
                        <CopyPlus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(isConfirming ? null : tpl.id)}
                        title="Excluir resposta"
                        aria-label={`Excluir ${tpl.title}`}
                        className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl transition-colors ${
                          isConfirming
                            ? 'bg-red-500/20 text-red-300'
                            : 'text-zinc-400 hover:bg-red-500/15 hover:text-red-300'
                        }`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <p className="mt-3.5 line-clamp-4 whitespace-pre-wrap text-sm leading-relaxed text-zinc-300">
                    {tpl.content}
                  </p>
                </div>

                <div className="mt-5 border-t border-white/[0.07] pt-3.5">
                  {isConfirming ? (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-red-200">
                        Excluir esta resposta?
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[36px] cursor-pointer px-2.5 text-xs text-zinc-400 hover:text-zinc-100"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDelete(tpl.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[36px] cursor-pointer rounded-lg bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-500"
                        >
                          Excluir
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopy(tpl)}
                        className="btn-gold inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            Copiar
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onSendToGenerator(tpl.content)}
                        className="btn-ghost inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-medium"
                      >
                        <Send className="h-3.5 w-3.5 text-[#F3C623]" aria-hidden="true" />
                        No link
                      </button>

                      <button
                        type="button"
                        onClick={() => onSendToFormatter(tpl.content)}
                        className="btn-ghost inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-medium"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[#E8D48B]" aria-hidden="true" />
                        Formatar
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
