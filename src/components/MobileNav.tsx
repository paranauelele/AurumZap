import { Bookmark, Link2, Sparkles } from 'lucide-react';
import { TabId } from '../types';

interface MobileNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  templateCount: number;
}

const ITEMS: { id: TabId; label: string; icon: typeof Link2 }[] = [
  { id: 'generator', label: 'Link & QR', icon: Link2 },
  { id: 'formatter', label: 'Formatador', icon: Sparkles },
  { id: 'templates', label: 'Respostas', icon: Bookmark },
];

export function MobileNav({ activeTab, onSelectTab, templateCount }: MobileNavProps) {
  return (
    <nav
      aria-label="Navegação mobile"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-[#09090B]/92 backdrop-blur-xl pb-safe md:hidden"
    >
      <div className="grid h-[58px] grid-cols-3 items-center px-2">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-[48px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
                isActive
                  ? 'text-[#F3C623]'
                  : 'text-zinc-400 active:text-zinc-100'
              }`}
            >
              <Icon className="h-[19px] w-[19px]" strokeWidth={isActive ? 2.2 : 1.75} aria-hidden="true" />
              <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                {item.id === 'templates' && templateCount > 0
                  ? `${item.label} (${templateCount})`
                  : item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
