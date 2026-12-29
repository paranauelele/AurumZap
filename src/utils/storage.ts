import {
  AppState,
  DEFAULT_STATE,
  QuickReply,
  TEMPLATE_CATEGORIES,
  TemplateCategory,
  QrErrorLevel,
  QrTheme,
} from '../types';
import { generateId } from './whatsapp';

export const STORAGE_KEY = 'aurumzap_state_v1';

const VALID_QR_THEMES: QrTheme[] = ['classic', 'champagne', 'obsidian-gold'];
const VALID_QR_LEVELS: QrErrorLevel[] = ['M', 'Q', 'H'];

function sanitizeCategory(value: unknown): TemplateCategory {
  if (
    typeof value === 'string' &&
    (TEMPLATE_CATEGORIES as readonly string[]).includes(value)
  ) {
    return value as TemplateCategory;
  }
  return 'Personalizada';
}

export function sanitizeTemplate(raw: unknown): QuickReply | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const title = typeof obj.title === 'string' ? obj.title.trim().slice(0, 80) : '';
  const content = typeof obj.content === 'string' ? obj.content.slice(0, 4000) : '';
  if (!title || !content.trim()) return null;

  return {
    id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.slice(0, 64) : generateId(),
    title,
    tag: typeof obj.tag === 'string' ? obj.tag.trim().slice(0, 40) : '',
    category: sanitizeCategory(obj.category),
    content,
    updatedAt:
      typeof obj.updatedAt === 'string' && !Number.isNaN(Date.parse(obj.updatedAt))
        ? obj.updatedAt
        : new Date().toISOString(),
  };
}

export function loadAppState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_STATE;

    const gen = parsed.generator;
    const fmt = parsed.formatter;
    const templates = Array.isArray(parsed.templates)
      ? parsed.templates
          .map(sanitizeTemplate)
          .filter((item): item is QuickReply => item !== null)
      : DEFAULT_STATE.templates;

    return {
      version: 1,
      generator: {
        ddi: typeof gen?.ddi === 'string' ? gen.ddi.replace(/\D/g, '').slice(0, 4) || '55' : '55',
        ddd: typeof gen?.ddd === 'string' ? gen.ddd.replace(/\D/g, '').slice(0, 4) : '',
        phone: typeof gen?.phone === 'string' ? gen.phone.replace(/\D/g, '').slice(0, 15) : '',
        message: typeof gen?.message === 'string' ? gen.message.slice(0, 4000) : DEFAULT_STATE.generator.message,
        qrTheme: gen?.qrTheme && VALID_QR_THEMES.includes(gen.qrTheme) ? gen.qrTheme : 'classic',
        qrErrorLevel: gen?.qrErrorLevel && VALID_QR_LEVELS.includes(gen.qrErrorLevel) ? gen.qrErrorLevel : 'M',
      },
      formatter: {
        rawText: typeof fmt?.rawText === 'string' ? fmt.rawText.slice(0, 4000) : DEFAULT_STATE.formatter.rawText,
        variables:
          fmt?.variables && typeof fmt.variables === 'object'
            ? Object.fromEntries(
                Object.entries(fmt.variables)
                  .filter(([k, v]) => typeof k === 'string' && typeof v === 'string')
                  .map(([k, v]) => [k.slice(0, 32), (v as string).slice(0, 120)])
              )
            : { ...DEFAULT_STATE.formatter.variables },
        resolveOnCopy: typeof fmt?.resolveOnCopy === 'boolean' ? fmt.resolveOnCopy : true,
      },
      templates,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveAppState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function exportTemplatesJson(templates: QuickReply[]): void {
  const payload = {
    app: 'AurumZap',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    templates,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `aurumzap-respostas-${dateStamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseImportedTemplates(rawJson: string): {
  templates: QuickReply[];
  error: string | null;
} {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    let candidateList: unknown[] | null = null;

    if (Array.isArray(parsed)) {
      candidateList = parsed;
    } else if (
      parsed &&
      typeof parsed === 'object' &&
      Array.isArray((parsed as Record<string, unknown>).templates)
    ) {
      candidateList = (parsed as Record<string, unknown>).templates as unknown[];
    }

    if (!candidateList) {
      return {
        templates: [],
        error: 'Formato inválido. O arquivo JSON precisa conter uma lista de respostas.',
      };
    }

    const sanitized = candidateList
      .map(sanitizeTemplate)
      .filter((item): item is QuickReply => item !== null)
      .map((item) => ({ ...item, id: generateId() }));

    if (sanitized.length === 0) {
      return {
        templates: [],
        error: 'Nenhuma resposta válida foi encontrada no arquivo.',
      };
    }

    return { templates: sanitized, error: null };
  } catch {
    return {
      templates: [],
      error: 'Não foi possível ler o JSON. Verifique se o arquivo não está corrompido.',
    };
  }
}
