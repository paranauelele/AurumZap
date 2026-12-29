import { Plus } from 'lucide-react';
import { TabId } from '../types';

interface HeaderProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onOpenNewTemplate: () => void;
}

const NAV_ITEMS: { id: TabId; label: string }[] = [
  { id: 'generator', label: 'Gerador wa.me' },
  { id: 'formatter', label: 'Formatador' },
  { id: 'templates', label: 'Respostas Rápidas' },
];

export function Header({ activeTab, onSelectTab, onOpenNewTemplate }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#09090B]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-[54px] max-w-6xl items-center justify-between gap-4 px-4 md:h-[68px] md:gap-8 md:px-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#topo"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('generator');
          }}
          className="font-display text-xl font-bold tracking-tight text-gold-gradient whitespace-nowrap shrink-0 md:text-2xl"
        >
          AurumZap
        </a>

        {/* Zone 2: Clean single-line desktop nav links */}
        <nav
          aria-label="Ferramentas principais"
          className="hidden items-center gap-8 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative cursor-pointer py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-[#F3C623]'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[22px] h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#F3C623] to-transparent"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary CTA */}
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={onOpenNewTemplate}
            className="btn-gold inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 md:min-h-[42px] md:px-4 md:text-sm"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Novo Template</span>
            <span className="sm:hidden">Novo</span>
          </button>
        </div>
      </div>
    </header>
  );
}
