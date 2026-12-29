import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Bookmark,
} from 'lucide-react';
import {
  COUNTRY_PRESETS,
  GeneratorState,
  QrErrorLevel,
  QrTheme,
  QuickReply,
} from '../types';
import {
  buildWaMeUrl,
  copyToClipboard,
  normalizeAndValidatePhone,
  onlyDigits,
  parsePastedPhone,
} from '../utils/whatsapp';

interface GeneratorViewProps {
  state: GeneratorState;
  templates: QuickReply[];
  onChange: (next: Partial<GeneratorState>) => void;
  onNotify: (text: string, tone?: 'success' | 'error' | 'info') => void;
  onOpenFormatter: () => void;
}

const QR_PALETTES: Record<
  QrTheme,
  { label: string; dark: string; light: string; frameClass: string; warning?: string }
> = {
  classic: {
    label: 'Clássico Claro',
    dark: '#09090B',
    light: '#FFFFFF',
    frameClass: 'bg-white border-white/80 ring-1 ring-[#D4AF37]/30 shadow-[0_0_36px_rgba(212,175,55,0.14)]',
  },
  champagne: {
    label: 'Marfim Ouro',
    dark: '#1E1705',
    light: '#FCF8EC',
    frameClass: 'bg-[#FCF8EC] border-[#E8D48B]/75 ring-1 ring-[#D4AF37]/40 shadow-[0_0_36px_rgba(212,175,55,0.16)]',
  },
  'obsidian-gold': {
    label: 'Obsidian Ouro',
    dark: '#F3C623',
    light: '#0D0D10',
    frameClass: 'bg-[#0D0D10] border-[#D4AF37]/75 ring-2 ring-[#F8E59A]/25 shadow-[0_0_36px_rgba(243,198,35,0.16)]',
    warning: 'Algumas câmeras antigas leem melhor QR Codes em fundo claro.',
  },
};

export function GeneratorView({
  state,
  templates,
  onChange,
  onNotify,
  onOpenFormatter,
}: GeneratorViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [qrReady, setQrReady] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');

  const validation = useMemo(
    () => normalizeAndValidatePhone(state.ddi, state.ddd, state.phone),
    [state.ddi, state.ddd, state.phone]
  );

  const generatedUrl = useMemo(() => {
    if (!validation.isValid) return '';
    return buildWaMeUrl(validation.fullDigits, state.message);
  }, [validation.isValid, validation.fullDigits, state.message]);

  const palette = QR_PALETTES[state.qrTheme];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!generatedUrl || !canvas) {
      setQrReady(false);
      setQrError(null);
      return;
    }

    let cancelled = false;
    QRCode.toCanvas(
      canvas,
      generatedUrl,
      {
        width: 248,
        margin: 3,
        errorCorrectionLevel: state.qrErrorLevel,
        color: {
          dark: palette.dark,
          light: palette.light,
        },
      },
      (err) => {
        if (cancelled) return;
        if (err) {
          setQrReady(false);
          setQrError(
            'A mensagem é longa demais para este nível de QR Code. Reduza o texto ou selecione correção M.'
          );
        } else {
          setQrReady(true);
          setQrError(null);
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [generatedUrl, palette.dark, palette.light, state.qrErrorLevel]);

  const handlePhoneInput = (raw: string) => {
    const digitsOnly = onlyDigits(raw);
    // Smart split when user pastes full number (e.g. "+55 (11) 99999-9999")
    if (raw.includes('+') || raw.includes('(') || digitsOnly.length >= 10) {
      const parsed = parsePastedPhone(raw, state.ddi, state.ddd);
      onChange({
        ddi: parsed.ddi,
        ddd: parsed.ddd,
        phone: parsed.phone.slice(0, 15),
      });
      return;
    }
    onChange({ phone: digitsOnly.slice(0, 15) });
  };

  const handleCopyUrl = async () => {
    if (!generatedUrl) return;
    const ok = await copyToClipboard(generatedUrl);
    if (ok) {
      setCopiedUrl(true);
      onNotify('Link wa.me copiado para a área de transferência.', 'success');
      window.setTimeout(() => setCopiedUrl(false), 1800);
    } else {
      onNotify('Não foi possível copiar automaticamente. Selecione e copie o link.', 'error');
    }
  };

  const handleDownloadPng = async () => {
    if (!generatedUrl) return;
    try {
      const dataUrl = await QRCode.toDataURL(generatedUrl, {
        width: 1024,
        margin: 3,
        errorCorrectionLevel: state.qrErrorLevel,
        color: {
          dark: palette.dark,
          light: palette.light,
        },
      });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `aurumzap-qr-${validation.fullDigits}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      onNotify('QR Code PNG (1024px) baixado.', 'success');
    } catch {
      onNotify('Erro ao gerar arquivo PNG do QR Code.', 'error');
    }
  };

  const handleDownloadSvg = async () => {
    if (!generatedUrl) return;
    try {
      const svgString = await QRCode.toString(generatedUrl, {
        type: 'svg',
        margin: 3,
        errorCorrectionLevel: state.qrErrorLevel,
        color: {
          dark: palette.dark,
          light: palette.light,
        },
      });
      const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `aurumzap-qr-${validation.fullDigits}.svg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      onNotify('QR Code SVG vetorial baixado.', 'success');
    } catch {
      onNotify('Erro ao gerar arquivo SVG do QR Code.', 'error');
    }
  };

  const handleApplyTemplate = (id: string) => {
    setSelectedTemplateId(id);
    const tpl = templates.find((t) => t.id === id);
    if (!tpl) return;
    onChange({ message: tpl.content });
    onNotify(`Template "${tpl.title}" inserido na mensagem.`, 'info');
  };

  const handleClear = () => {
    onChange({ ddi: '55', ddd: '', phone: '', message: '' });
    setSelectedTemplateId('');
    onNotify('Campos do gerador limpos.', 'info');
  };

  const hasTypedPhone = Boolean(state.ddd.trim() || state.phone.trim());
  const isPresetCountry = COUNTRY_PRESETS.some((p) => p.code === state.ddi);

  return (
    <section
      aria-labelledby="generator-heading"
      className="relative isolate mx-auto w-full max-w-5xl space-y-7 py-1 sm:py-2"
    >
      {/* Subtle diffused golden aura behind central workspace */}
      <div
        aria-hidden="true"
        className="gold-aura pointer-events-none absolute -inset-x-6 -inset-y-6 -z-10 rounded-[40px] opacity-90 sm:-inset-x-10"
      />

      {/* Centered editorial heading */}
      <div className="mx-auto max-w-2xl text-center">
        <h1
          id="generator-heading"
          className="font-display text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl"
        >
          Gerador de link <span className="text-gold-gradient">wa.me</span> e QR Code
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-zinc-400">
          Sanitização automática de número, codificação segura de acentos e emojis, e QR Code gerado localmente no navegador.
        </p>
      </div>

      {/* Main balanced 2-column desktop split */}
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Left: Form & Generated URL */}
        <div className="glass-panel flex flex-col justify-between rounded-2xl p-5 sm:p-7 lg:col-span-7">
          <div className="space-y-5">
            {/* Country Preset + DDI/DDD/Phone */}
            <div className="space-y-4">
              <div className="flex flex-col gap-3.5">
                <div className="w-full">
                  <label
                    htmlFor="country-preset"
                    className="mb-1.5 block text-xs font-medium text-zinc-300"
                  >
                    País (DDI padrão)
                  </label>
                  <select
                    id="country-preset"
                    value={isPresetCountry ? state.ddi : 'custom'}
                    onChange={(e) => {
                      if (e.target.value !== 'custom') {
                        onChange({ ddi: e.target.value });
                      }
                    }}
                    className="glass-input min-h-[46px] w-full rounded-xl px-3.5 text-sm text-zinc-100"
                  >
                    {COUNTRY_PRESETS.map((preset) => (
                      <option
                        key={preset.code}
                        value={preset.code}
                        className="bg-[#121216] text-zinc-100"
                      >
                        {preset.label}
                      </option>
                    ))}
                    <option value="custom" className="bg-[#121216] text-zinc-100">
                      Outro DDI
                    </option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-12">
                  <div className="col-span-1 sm:col-span-3">
                    <label
                      htmlFor="wa-ddi"
                      className="mb-1.5 block text-xs font-medium text-zinc-300"
                    >
                      DDI
                    </label>
                    <div className="relative">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-zinc-500"
                      >
                        +
                      </span>
                      <input
                        id="wa-ddi"
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        value={state.ddi}
                        onChange={(e) => onChange({ ddi: onlyDigits(e.target.value).slice(0, 4) })}
                        placeholder="55"
                        className="glass-input min-h-[46px] w-full rounded-xl pl-6 pr-3 font-mono text-sm tabular-nums text-zinc-100 placeholder:text-zinc-600"
                      />
                    </div>
                  </div>

                  <div className="col-span-1 sm:col-span-3">
                    <label
                      htmlFor="wa-ddd"
                      className="mb-1.5 block text-xs font-medium text-zinc-300"
                    >
                      DDD
                    </label>
                    <input
                      id="wa-ddd"
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={state.ddd}
                      onChange={(e) => onChange({ ddd: onlyDigits(e.target.value).slice(0, 4) })}
                      placeholder={state.ddi === '55' ? '11' : 'Opc.'}
                      className="glass-input min-h-[46px] w-full rounded-xl px-3.5 font-mono text-sm tabular-nums text-zinc-100 placeholder:text-zinc-600"
                    />
                  </div>

                  <div className="col-span-2 sm:col-span-6">
                    <label
                      htmlFor="wa-phone"
                      className="mb-1.5 block text-xs font-medium text-zinc-300"
                    >
                      Número
                    </label>
                    <input
                      id="wa-phone"
                      type="tel"
                      inputMode="tel"
                      value={state.phone}
                      onChange={(e) => handlePhoneInput(e.target.value)}
                      placeholder={state.ddi === '55' ? '99999-9999' : 'Número completo'}
                      aria-invalid={hasTypedPhone && !validation.isValid}
                      className="glass-input min-h-[46px] w-full rounded-xl px-3.5 font-mono text-sm tabular-nums text-zinc-100 placeholder:text-zinc-600"
                    />
                  </div>
                </div>
              </div>

              {/* Validation & Normalized feedback (unboxed text, not pill) */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                {validation.isValid ? (
                  <p className="font-medium text-[#E8D48B]">
                    Número pronto ·{' '}
                    <span className="font-mono tabular-nums text-zinc-200">
                      {validation.formattedDisplay}
                    </span>
                  </p>
                ) : hasTypedPhone ? (
                  <p role="alert" className="text-amber-300">
                    {validation.error}
                  </p>
                ) : (
                  <p className="text-zinc-500">
                    Dica: cole um telefone formatado como +55 (11) 98765-4321 para preencher automaticamente.
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-white/[0.07]" />

            {/* Message Input */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="wa-message"
                  className="text-xs font-medium text-zinc-300"
                >
                  Mensagem inicial (opcional)
                </label>
                <div className="flex items-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={onOpenFormatter}
                    className="inline-flex cursor-pointer items-center gap-1 text-[#E8D48B] transition-colors hover:text-[#F3C623]"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Abrir formatador
                  </button>
                  <span aria-hidden="true" className="text-zinc-700">·</span>
                  <span className="font-mono tabular-nums text-zinc-500">
                    {state.message.length} car.
                  </span>
                </div>
              </div>

              <textarea
                id="wa-message"
                rows={4}
                maxLength={4000}
                value={state.message}
                onChange={(e) => onChange({ message: e.target.value })}
                placeholder="Digite a mensagem que já virá preenchida no WhatsApp..."
                className="glass-input w-full resize-y rounded-xl px-3.5 py-3 text-sm leading-relaxed text-zinc-100 placeholder:text-zinc-500"
              />

              {/* Quick template selector */}
              {templates.length > 0 && (
                <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-1.5 text-xs text-zinc-400 shrink-0">
                    <Bookmark className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
                    <span>Inserir resposta rápida:</span>
                  </div>
                  <select
                    aria-label="Selecionar resposta rápida"
                    value={selectedTemplateId}
                    onChange={(e) => handleApplyTemplate(e.target.value)}
                    className="glass-input min-h-[40px] flex-1 rounded-xl px-3 text-xs text-zinc-200"
                  >
                    <option value="" className="bg-[#121216] text-zinc-400">
                      Escolha um template salvo...
                    </option>
                    {templates.map((tpl) => (
                      <option key={tpl.id} value={tpl.id} className="bg-[#121216] text-zinc-100">
                        {tpl.title} — {tpl.category}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Output URL + Action Buttons */}
          <div className="mt-6 space-y-3 border-t border-white/[0.07] pt-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-300">Prévia do link oficial</span>
              {generatedUrl && (
                <span className="font-mono tabular-nums text-zinc-500">
                  {generatedUrl.length} caracteres codificados
                </span>
              )}
            </div>

            <div className="min-h-[54px] break-all rounded-xl border border-white/[0.08] bg-[#09090B]/80 px-3.5 py-3 font-mono text-xs leading-relaxed text-[#E8D48B] sm:text-[13px]">
              {generatedUrl || (
                <span className="font-sans text-zinc-500">
                  Preencha um número válido acima para gerar o link wa.me.
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 pt-1.5 sm:grid-cols-3 sm:gap-2.5">
              <button
                type="button"
                onClick={handleCopyUrl}
                disabled={!generatedUrl}
                className="btn-gold inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold sm:min-h-[44px]"
              >
                {copiedUrl ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Copiar link
                  </>
                )}
              </button>

              {generatedUrl ? (
                <a
                  href={generatedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-zinc-100 sm:min-h-[44px]"
                >
                  <ExternalLink className="h-4 w-4 text-[#F3C623]" aria-hidden="true" />
                  Testar link
                </a>
              ) : (
                <span
                  aria-disabled="true"
                  className="btn-ghost inline-flex min-h-[46px] cursor-not-allowed items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium opacity-40 sm:min-h-[44px]"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Testar link
                </span>
              )}

              <button
                type="button"
                onClick={handleClear}
                className="btn-ghost inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-zinc-300 sm:min-h-[44px]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Limpar
              </button>
            </div>
          </div>
        </div>

        {/* Right: QR Code Studio */}
        <div className="glass-panel-gold flex flex-col justify-between rounded-2xl p-5 sm:p-7 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-zinc-100">
                QR Code instantâneo
              </h2>
              <p className="text-xs text-zinc-400">
                Renderização local · 100% offline
              </p>
            </div>
            <QrCode className="h-5 w-5 text-[#D4AF37]" aria-hidden="true" />
          </div>

          {/* Canvas Container */}
          <div className="my-6 flex flex-1 flex-col items-center justify-center">
            {generatedUrl ? (
              <div className="flex flex-col items-center gap-3.5">
                <div
                  className={`rounded-2xl border p-4 transition-colors sm:p-4.5 ${palette.frameClass}`}
                >
                  <canvas
                    ref={canvasRef}
                    aria-label={`QR Code para ${validation.formattedDisplay}`}
                    className={`block h-[220px] w-[220px] rounded-md sm:h-[248px] sm:w-[248px] ${
                      qrError ? 'hidden' : 'block'
                    }`}
                  />
                  {qrError && (
                    <div className="flex h-[220px] w-[220px] items-center justify-center p-4 text-center text-xs text-red-700">
                      {qrError}
                    </div>
                  )}
                </div>

                <p className="text-center text-xs text-zinc-400">
                  {qrReady && (
                    <span className="font-mono tabular-nums text-zinc-200">
                      {validation.formattedDisplay}
                    </span>
                  )}
                  {palette.warning && (
                    <span className="mt-1 block text-amber-300/90">
                      {palette.warning}
                    </span>
                  )}
                </p>
              </div>
            ) : (
              <div className="flex h-[248px] w-full max-w-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.12] bg-[#09090B]/45 px-6 text-center">
                <QrCode className="mb-3 h-10 w-10 text-zinc-600" aria-hidden="true" />
                <p className="text-sm font-medium text-zinc-300">
                  Aguardando número válido
                </p>
                <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                  Assim que você preencher DDD e telefone, o QR Code aparecerá pronto para leitura e download.
                </p>
              </div>
            )}
          </div>

          {/* Style + Error Correction + Downloads */}
          <div className="space-y-4 border-t border-white/[0.08] pt-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Contraste visual</span>
                <label htmlFor="qr-error-level" className="text-zinc-400">
                  Correção
                </label>
              </div>
              <div className="flex items-center gap-2">
                <div className="grid flex-1 grid-cols-3 gap-1 rounded-xl border border-white/[0.07] bg-[#09090B]/60 p-1">
                  {(Object.keys(QR_PALETTES) as QrTheme[]).map((themeKey) => {
                    const active = state.qrTheme === themeKey;
                    return (
                      <button
                        key={themeKey}
                        type="button"
                        onClick={() => onChange({ qrTheme: themeKey })}
                        className={`min-h-[36px] cursor-pointer rounded-lg px-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#D4AF37]/20 text-[#F8E59A]'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {themeKey === 'classic'
                          ? 'Claro'
                          : themeKey === 'champagne'
                            ? 'Marfim'
                            : 'Ouro'}
                      </button>
                    );
                  })}
                </div>

                <select
                  id="qr-error-level"
                  value={state.qrErrorLevel}
                  onChange={(e) => onChange({ qrErrorLevel: e.target.value as QrErrorLevel })}
                  className="glass-input min-h-[44px] w-[72px] rounded-xl px-2 font-mono text-xs text-zinc-100"
                >
                  <option value="M" className="bg-[#121216]">M</option>
                  <option value="Q" className="bg-[#121216]">Q</option>
                  <option value="H" className="bg-[#121216]">H</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={!qrReady}
                className="btn-gold inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap sm:text-sm"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Baixar PNG
              </button>
              <button
                type="button"
                onClick={handleDownloadSvg}
                disabled={!qrReady}
                className="btn-ghost inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium whitespace-nowrap sm:text-sm"
              >
                <FileCode2 className="h-4 w-4 text-[#E8D48B]" aria-hidden="true" />
                Baixar SVG
              </button>
            </div>

            <p className="flex items-center gap-1.5 text-[11px] text-zinc-500">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]/80" aria-hidden="true" />
              Gerado com biblioteca local no navegador — nenhum dado é enviado a servidores.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
