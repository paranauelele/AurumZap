export type TabId = 'generator' | 'formatter' | 'templates';

export type QrTheme = 'classic' | 'champagne' | 'obsidian-gold';
export type QrErrorLevel = 'M' | 'Q' | 'H';

export const TEMPLATE_CATEGORIES = [
  'Vendas',
  'Atendimento',
  'Orçamento',
  'Pós-venda',
  'Suporte',
  'Personalizada',
] as const;

export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number];

export interface QuickReply {
  id: string;
  title: string;
  tag: string;
  category: TemplateCategory;
  content: string;
  updatedAt: string;
}

export interface GeneratorState {
  ddi: string;
  ddd: string;
  phone: string;
  message: string;
  qrTheme: QrTheme;
  qrErrorLevel: QrErrorLevel;
}

export interface FormatterState {
  rawText: string;
  variables: Record<string, string>;
  resolveOnCopy: boolean;
}

export interface AppState {
  version: number;
  generator: GeneratorState;
  formatter: FormatterState;
  templates: QuickReply[];
}

export interface CountryPreset {
  code: string;
  label: string;
}

export const COUNTRY_PRESETS: CountryPreset[] = [
  { code: '55', label: 'Brasil (+55)' },
  { code: '351', label: 'Portugal (+351)' },
  { code: '1', label: 'EUA / Canadá (+1)' },
  { code: '54', label: 'Argentina (+54)' },
  { code: '598', label: 'Uruguai (+598)' },
  { code: '595', label: 'Paraguai (+595)' },
  { code: '244', label: 'Angola (+244)' },
  { code: '258', label: 'Moçambique (+258)' },
  { code: '34', label: 'Espanha (+34)' },
  { code: '44', label: 'Reino Unido (+44)' },
];

export const VARIABLE_TOKENS = [
  { key: 'nome', label: 'Nome', placeholder: 'Ex.: Mariana Silva' },
  { key: 'valor', label: 'Valor', placeholder: 'Ex.: R$ 490,00' },
  { key: 'produto', label: 'Produto', placeholder: 'Ex.: Consultoria Mensal' },
  { key: 'data', label: 'Data', placeholder: 'Ex.: 15/01/2027' },
  { key: 'horario', label: 'Horário', placeholder: 'Ex.: 14h30' },
  { key: 'empresa', label: 'Empresa', placeholder: 'Ex.: Aurum Studio' },
] as const;

export const DEFAULT_TEMPLATES: QuickReply[] = [
  {
    id: 'tpl-boas-vindas',
    title: 'Boas-vindas comercial',
    tag: 'primeiro contato',
    category: 'Atendimento',
    content:
      'Olá, *{nome}*! Seja bem-vindo(a) à *{empresa}*.\n\nRecebi sua mensagem e já vou te ajudar. Para agilizar, me conta rapidinho:\n- Qual serviço ou produto você procura?\n- Para qual data precisa?',
    updatedAt: '2026-12-28T12:00:00.000Z',
  },
  {
    id: 'tpl-envio-orcamento',
    title: 'Envio de orçamento',
    tag: 'proposta',
    category: 'Orçamento',
    content:
      'Oi, *{nome}*! Segue o resumo da sua proposta para *{produto}*:\n\nValor total: *{valor}*\nValidade: até *{data}*\n\n_Inclui acompanhamento e suporte durante toda a entrega._\nQualquer dúvida ou ajuste, é só responder aqui.',
    updatedAt: '2026-12-28T12:00:00.000Z',
  },
  {
    id: 'tpl-followup-suave',
    title: 'Retorno de proposta',
    tag: 'follow-up',
    category: 'Vendas',
    content:
      'Olá, *{nome}*, tudo bem?\n\nPassando apenas para saber se conseguiu avaliar a proposta de *{produto}* ({valor}) que enviei.\n\nSe quiser revisar prazo ou forma de pagamento, fico à disposição.',
    updatedAt: '2026-12-28T12:00:00.000Z',
  },
  {
    id: 'tpl-confirmacao-agenda',
    title: 'Confirmação de agendamento',
    tag: 'agenda',
    category: 'Atendimento',
    content:
      'Confirmado, *{nome}*.\n\nNosso atendimento está reservado para:\nData: *{data}*\nHorário: *{horario}*\n\n> Caso precise reagendar, avise com pelo menos 2 horas de antecedência.',
    updatedAt: '2026-12-28T12:00:00.000Z',
  },
  {
    id: 'tpl-pos-venda',
    title: 'Acompanhamento pós-venda',
    tag: 'feedback',
    category: 'Pós-venda',
    content:
      'Oi, *{nome}*! Obrigado pela confiança na *{empresa}*.\n\nComo está sendo sua experiência com *{produto}* até agora? Se tiver qualquer dúvida de uso, estou por aqui para ajudar.',
    updatedAt: '2026-12-28T12:00:00.000Z',
  },
  {
    id: 'tpl-suporte-dados',
    title: 'Triagem de suporte',
    tag: 'suporte rápido',
    category: 'Suporte',
    content:
      'Olá, *{nome}*! Para resolver seu chamado mais rápido, me envie:\n1. Descrição breve do ocorrido\n2. Print da tela (se houver)\n3. E-mail ou pedido cadastrado\n\nAssim que receber, já retorno com a solução.',
    updatedAt: '2026-12-28T12:00:00.000Z',
  },
];

export const DEFAULT_STATE: AppState = {
  version: 1,
  generator: {
    ddi: '55',
    ddd: '',
    phone: '',
    message: 'Olá! Vim pelo link direto e gostaria de mais informações.',
    qrTheme: 'classic',
    qrErrorLevel: 'M',
  },
  formatter: {
    rawText:
      'Olá, *{nome}*! Segue o resumo do seu pedido:\n\n- Item: {produto}\n- Investimento: *{valor}*\n- Previsão: {data}\n\n_Qualquer ajuste, responda por aqui._',
    variables: {
      nome: '',
      valor: '',
      produto: '',
      data: '',
      horario: '',
      empresa: '',
    },
    resolveOnCopy: true,
  },
  templates: DEFAULT_TEMPLATES,
};
