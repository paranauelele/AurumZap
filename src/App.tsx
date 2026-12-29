import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  DEFAULT_STATE,
  FormatterState,
  GeneratorState,
  QuickReply,
  TabId,
  TemplateCategory,
} from './types';
import {
  STORAGE_KEY,
  exportTemplatesJson,
  loadAppState,
  saveAppState,
} from './utils/storage';
import { generateId } from './utils/whatsapp';
import { Header } from './components/Header';
import { MobileNav } from './components/MobileNav';
import { GeneratorView } from './components/GeneratorView';
import { FormatterView } from './components/FormatterView';
import { TemplatesView } from './components/TemplatesView';
import { TemplateModal } from './components/TemplateModal';
import { ConfirmModal } from './components/ConfirmModal';
import { Toast, ToastMessage, ToastTone } from './components/Toast';

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<TabId>('generator');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Partial<QuickReply> | null>(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  // Auto-persist state to localStorage whenever it changes
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Clean up toast timer on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const notify = useCallback((text: string, tone: ToastTone = 'info') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2800);
  }, []);

  const updateGenerator = useCallback((patch: Partial<GeneratorState>) => {
    setState((prev) => ({
      ...prev,
      generator: { ...prev.generator, ...patch },
    }));
  }, []);

  const updateFormatter = useCallback((patch: Partial<FormatterState>) => {
    setState((prev) => ({
      ...prev,
      formatter: { ...prev.formatter, ...patch },
    }));
  }, []);

  const handleOpenNewTemplate = useCallback(() => {
    setEditingTemplate(null);
    setTemplateModalOpen(true);
  }, []);

  const handleOpenSaveFromFormatter = useCallback((content: string) => {
    setEditingTemplate({
      title: '',
      category: 'Personalizada',
      tag: '',
      content,
    });
    setTemplateModalOpen(true);
  }, []);

  const handleEditTemplate = useCallback((template: QuickReply) => {
    setEditingTemplate(template);
    setTemplateModalOpen(true);
  }, []);

  const handleSaveTemplate = useCallback(
    (data: {
      id?: string;
      title: string;
      tag: string;
      category: TemplateCategory;
      content: string;
    }) => {
      const now = new Date().toISOString();
      if (data.id) {
        setState((prev) => ({
          ...prev,
          templates: prev.templates.map((tpl) =>
            tpl.id === data.id
              ? {
                  ...tpl,
                  title: data.title,
                  tag: data.tag,
                  category: data.category,
                  content: data.content,
                  updatedAt: now,
                }
              : tpl
          ),
        }));
        notify('Resposta rápida atualizada.', 'success');
      } else {
        const created: QuickReply = {
          id: generateId(),
          title: data.title,
          tag: data.tag,
          category: data.category,
          content: data.content,
          updatedAt: now,
        };
        setState((prev) => ({
          ...prev,
          templates: [created, ...prev.templates],
        }));
        notify('Nova resposta rápida salva localmente.', 'success');
      }
    },
    [notify]
  );

  const handleDuplicateTemplate = useCallback(
    (tpl: QuickReply) => {
      const copy: QuickReply = {
        ...tpl,
        id: generateId(),
        title: `${tpl.title} (cópia)`.slice(0, 80),
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        templates: [copy, ...prev.templates],
      }));
      notify('Resposta duplicada.', 'info');
    },
    [notify]
  );

  const handleDeleteTemplate = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        templates: prev.templates.filter((tpl) => tpl.id !== id),
      }));
      notify('Resposta removida.', 'info');
    },
    [notify]
  );

  const handleImportTemplates = useCallback(
    (items: QuickReply[], mode: 'merge' | 'replace') => {
      setState((prev) => ({
        ...prev,
        templates: mode === 'replace' ? items : [...items, ...prev.templates],
      }));
      notify(
        mode === 'replace'
          ? `Biblioteca substituída por ${items.length} resposta(s).`
          : `${items.length} resposta(s) adicionada(s) à biblioteca.`,
        'success'
      );
    },
    [notify]
  );

  const handleSendToGenerator = useCallback(
    (text: string) => {
      updateGenerator({ message: text });
      setActiveTab('generator');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      notify('Mensagem carregada no gerador wa.me.', 'success');
    },
    [updateGenerator, notify]
  );

  const handleSendToFormatter = useCallback(
    (content: string) => {
      updateFormatter({ rawText: content });
      setActiveTab('formatter');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      notify('Texto aberto no formatador.', 'info');
    },
    [updateFormatter, notify]
  );

  const handleResetDefaults = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    setState(DEFAULT_STATE);
    setResetModalOpen(false);
    notify('Dados restaurados para o padrão inicial.', 'success');
  }, [notify]);

  const handleClearAll = useCallback(() => {
    const emptyState: AppState = {
      version: 1,
      generator: {
        ddi: '55',
        ddd: '',
        phone: '',
        message: '',
        qrTheme: 'classic',
        qrErrorLevel: 'M',
      },
      formatter: {
        rawText: '',
        variables: {},
        resolveOnCopy: true,
      },
      templates: [],
    };
    setState(emptyState);
    setResetModalOpen(false);
    notify('Todos os dados locais foram limpos.', 'info');
  }, [notify]);

  return (
    <div id="topo" className="flex min-h-dvh flex-col">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenNewTemplate={handleOpenNewTemplate}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 sm:pt-8 md:px-8 md:pb-12">
        {activeTab === 'generator' && (
          <GeneratorView
            state={state.generator}
            templates={state.templates}
            onChange={updateGenerator}
            onNotify={notify}
            onOpenFormatter={() => setActiveTab('formatter')}
          />
        )}

        {activeTab === 'formatter' && (
          <FormatterView
            state={state.formatter}
            onChange={updateFormatter}
            onSendToGenerator={handleSendToGenerator}
            onSaveAsTemplate={handleOpenSaveFromFormatter}
            onNotify={notify}
          />
        )}

        {activeTab === 'templates' && (
          <TemplatesView
            templates={state.templates}
            onCreateNew={handleOpenNewTemplate}
            onEdit={handleEditTemplate}
            onDuplicate={handleDuplicateTemplate}
            onDelete={handleDeleteTemplate}
            onImport={handleImportTemplates}
            onSendToGenerator={handleSendToGenerator}
            onSendToFormatter={handleSendToFormatter}
            onNotify={notify}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="mb-[58px] border-t border-white/[0.07] bg-[#09090B]/50 md:mb-0">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between md:px-8">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-display font-semibold text-zinc-300">AurumZap</span>
            <span aria-hidden="true">·</span>
            <span>100% no navegador</span>
            <span aria-hidden="true">·</span>
            <span>Sem cadastro ou envio para servidores</span>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => {
                exportTemplatesJson(state.templates);
                notify('Backup JSON exportado.', 'success');
              }}
              className="cursor-pointer transition-colors hover:text-[#E8D48B]"
            >
              Exportar backup
            </button>
            <span aria-hidden="true" className="text-zinc-700">·</span>
            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              className="cursor-pointer transition-colors hover:text-red-300"
            >
              Resetar dados
            </button>
          </div>
        </div>
      </footer>

      <MobileNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        templateCount={state.templates.length}
      />

      <TemplateModal
        open={templateModalOpen}
        initialTemplate={editingTemplate}
        onSave={handleSaveTemplate}
        onClose={() => setTemplateModalOpen(false)}
      />

      <ConfirmModal
        open={resetModalOpen}
        title="Gerenciar dados locais"
        description="Você pode restaurar os templates iniciais de exemplo ou apagar todos os dados salvos neste navegador. Essa ação não pode ser desfeita."
        secondaryLabel="Restaurar padrão"
        confirmLabel="Apagar tudo"
        onSecondary={handleResetDefaults}
        onConfirm={handleClearAll}
        onClose={() => setResetModalOpen(false)}
      />

      <Toast toast={toast} />
    </div>
  );
}
