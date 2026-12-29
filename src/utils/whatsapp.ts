export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export interface NormalizedPhoneResult {
  ddi: string;
  ddd: string;
  phone: string;
  fullDigits: string;
  isValid: boolean;
  error: string | null;
  formattedDisplay: string;
}

/**
 * Smart parser when a user pastes a full formatted number (e.g. "+55 (11) 98765-4321")
 * into the phone field.
 */
export function parsePastedPhone(
  rawInput: string,
  currentDdi: string,
  currentDdd: string
): { ddi: string; ddd: string; phone: string } {
  const trimmed = rawInput.trim();
  const digits = onlyDigits(trimmed);

  // If user pasted an international number starting with '+' or with 12-13 digits starting with 55
  if ((trimmed.startsWith('+') || digits.startsWith('55')) && digits.length >= 12) {
    if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) {
      return {
        ddi: '55',
        ddd: digits.slice(2, 4),
        phone: digits.slice(4),
      };
    }
  }

  // If user pasted a Brazilian number with DDD (10 or 11 digits) and DDI is 55
  if (onlyDigits(currentDdi || '55') === '55' && (digits.length === 10 || digits.length === 11)) {
    return {
      ddi: '55',
      ddd: digits.slice(0, 2),
      phone: digits.slice(2),
    };
  }

  return {
    ddi: onlyDigits(currentDdi || '55'),
    ddd: onlyDigits(currentDdd),
    phone: digits,
  };
}

export function normalizeAndValidatePhone(
  rawDdi: string,
  rawDdd: string,
  rawPhone: string
): NormalizedPhoneResult {
  const ddi = onlyDigits(rawDdi) || '55';
  const ddd = onlyDigits(rawDdd);
  const phone = onlyDigits(rawPhone);
  const fullDigits = `${ddi}${ddd}${phone}`;

  if (!ddd && !phone) {
    return {
      ddi,
      ddd,
      phone,
      fullDigits,
      isValid: false,
      error: 'Informe o número com DDD para gerar o link.',
      formattedDisplay: '',
    };
  }

  if (ddi.length < 1 || ddi.length > 4) {
    return {
      ddi,
      ddd,
      phone,
      fullDigits,
      isValid: false,
      error: 'DDI inválido. Use de 1 a 4 dígitos (ex.: 55).',
      formattedDisplay: '',
    };
  }

  // Brazil-specific validation (+55)
  if (ddi === '55') {
    const national = `${ddd}${phone}`;
    if (national.length < 10) {
      return {
        ddi,
        ddd,
        phone,
        fullDigits,
        isValid: false,
        error: 'Número brasileiro incompleto. Use DDD + 8 ou 9 dígitos (ex.: 11 99999-9999).',
        formattedDisplay: formatDisplayPhone(ddi, ddd, phone),
      };
    }
    if (national.length > 11) {
      return {
        ddi,
        ddd,
        phone,
        fullDigits,
        isValid: false,
        error: 'Número brasileiro excede 11 dígitos (DDD + 9 dígitos).',
        formattedDisplay: formatDisplayPhone(ddi, ddd, phone),
      };
    }
  } else {
    // General E.164 international phone validation (7 to 15 total digits)
    if (fullDigits.length < 7 || fullDigits.length > 15) {
      return {
        ddi,
        ddd,
        phone,
        fullDigits,
        isValid: false,
        error: 'Número internacional deve ter entre 7 e 15 dígitos no total (com DDI).',
        formattedDisplay: formatDisplayPhone(ddi, ddd, phone),
      };
    }
  }

  return {
    ddi,
    ddd,
    phone,
    fullDigits,
    isValid: true,
    error: null,
    formattedDisplay: formatDisplayPhone(ddi, ddd, phone),
  };
}

export function formatDisplayPhone(ddi: string, ddd: string, phone: string): string {
  if (!ddi && !ddd && !phone) return '';
  if (ddi === '55') {
    const national = `${ddd}${phone}`;
    const area = national.slice(0, 2);
    const local = national.slice(2);
    if (local.length === 9) {
      return `+55 (${area}) ${local.slice(0, 5)}-${local.slice(5)}`;
    }
    if (local.length === 8) {
      return `+55 (${area}) ${local.slice(0, 4)}-${local.slice(4)}`;
    }
    return `+55 ${ddd ? `(${ddd}) ` : ''}${phone}`;
  }
  return `+${ddi}${ddd ? ` ${ddd}` : ''}${phone ? ` ${phone}` : ''}`;
}

export function buildWaMeUrl(fullDigits: string, message: string): string {
  if (!fullDigits) return '';
  const base = `https://wa.me/${fullDigits}`;
  const trimmedMessage = message;
  if (!trimmedMessage.length) return base;
  return `${base}?text=${encodeURIComponent(trimmedMessage)}`;
}

export function resolveVariables(
  text: string,
  variables: Record<string, string>
): string {
  return text.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key: string) => {
    const value = variables[key];
    return value && value.trim().length > 0 ? value : match;
  });
}

export function extractVariablesFromText(text: string): string[] {
  const matches = new Set<string>();
  const regex = /\{([a-zA-Z0-9_]+)\}/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    matches.add(match[1]);
  }
  return Array.from(matches);
}

/**
 * Copy text to clipboard with reliable fallback for mobile browsers and iframes.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy textarea copy
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const success = document.execCommand('copy');
    document.body.removeChild(textarea);
    return success;
  } catch {
    return false;
  }
}

export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; children: InlineToken[] }
  | { type: 'italic'; children: InlineToken[] }
  | { type: 'strike'; children: InlineToken[] }
  | { type: 'mono'; value: string }
  | { type: 'code'; value: string }
  | { type: 'url'; value: string }
  | { type: 'variable'; value: string };

/**
 * Safe inline parser for WhatsApp formatting syntax without any raw HTML injection.
 */
export function parseWhatsAppInline(input: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let i = 0;

  const pushText = (chunk: string) => {
    if (!chunk) return;
    const prev = tokens[tokens.length - 1];
    if (prev && prev.type === 'text') {
      prev.value += chunk;
    } else {
      tokens.push({ type: 'text', value: chunk });
    }
  };

  while (i < input.length) {
    // Triple backtick monospace ```text```
    if (input.startsWith('```', i)) {
      const end = input.indexOf('```', i + 3);
      if (end !== -1 && end > i + 3) {
        tokens.push({ type: 'mono', value: input.slice(i + 3, end) });
        i = end + 3;
        continue;
      }
    }

    // Inline code `text`
    if (input[i] === '`') {
      const end = input.indexOf('`', i + 1);
      if (end !== -1 && end > i + 1) {
        tokens.push({ type: 'code', value: input.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }

    // Bold *text*, Italic _text_, Strike ~text~
    const ch = input[i];
    if (ch === '*' || ch === '_' || ch === '~') {
      const prevChar = i > 0 ? input[i - 1] : ' ';
      const nextChar = i + 1 < input.length ? input[i + 1] : '';
      const validOpen = /\s|[([{.,;:!?\-]/.test(prevChar) || i === 0;
      if (validOpen && nextChar && !/\s/.test(nextChar)) {
        const closeIndex = findClosingDelimiter(input, i + 1, ch);
        if (closeIndex !== -1) {
          const inner = input.slice(i + 1, closeIndex);
          const type = ch === '*' ? 'bold' : ch === '_' ? 'italic' : 'strike';
          tokens.push({ type, children: parseWhatsAppInline(inner) });
          i = closeIndex + 1;
          continue;
        }
      }
    }

    // Highlight unresolved {variable}
    if (ch === '{') {
      const varMatch = input.slice(i).match(/^\{([a-zA-Z0-9_]+)\}/);
      if (varMatch) {
        tokens.push({ type: 'variable', value: varMatch[0] });
        i += varMatch[0].length;
        continue;
      }
    }

    // Plain URLs (https:// or http://)
    if (input.startsWith('https://', i) || input.startsWith('http://', i)) {
      const urlMatch = input.slice(i).match(/^https?:\/\/[^\s<>()]+/);
      if (urlMatch) {
        tokens.push({ type: 'url', value: urlMatch[0] });
        i += urlMatch[0].length;
        continue;
      }
    }

    pushText(ch);
    i += 1;
  }

  return tokens;
}

function findClosingDelimiter(input: string, start: number, delimiter: string): number {
  for (let j = start; j < input.length; j += 1) {
    if (input[j] === delimiter) {
      const before = input[j - 1];
      const after = j + 1 < input.length ? input[j + 1] : ' ';
      if (!/\s/.test(before) && (j + 1 === input.length || /[\s)\]}.,;:!?*_~]/.test(after))) {
        return j;
      }
    }
  }
  return -1;
}

export function formatShortDate(iso: string): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'short',
    }).format(date);
  } catch {
    return '';
  }
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tpl-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
