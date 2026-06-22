import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { NAV_ITEMS, segmentPath } from '../app/navConfig';
import { PLUGIN_MOUNT_PATH } from '../app/paths';
import { useStore } from '../app/stores/StoreContext';
import { VerificationBanner } from './VerificationBanner';

/** Активный таб по пути (самый длинный совпавший сегмент). */
function isActive(pathname: string, segment: string): boolean {
  const full = segmentPath(segment);
  if (segment === '') {
    return pathname === PLUGIN_MOUNT_PATH || pathname === `${PLUGIN_MOUNT_PATH}/` || pathname === '/';
  }
  return pathname.startsWith(full);
}

/**
 * Мобильная оболочка PurrQuest: колонка max-w-md + нижняя таб-навигация,
 * как в макете. Всё под .pq-root, чтобы scoped-стили не протекали в хост.
 */
export const AppShell = observer(function AppShell({ children }: { children: React.ReactNode }) {
  const { bootstrapStore, progressionStore, petStore, journalStore } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  // Нижнюю навигацию показываем только за пределами жёсткого онбординг-гейта:
  // нужен питомец И пройденный ассессмент. Иначе вкладки «мёртвые» (гейт их
  // перехватывает) и выглядят как баг.
  const showNav = petStore.hasPets && !bootstrapStore.needsAssessment;

  useEffect(() => {
    void bootstrapStore.load();
    void progressionStore.load();
    void petStore.load();
    void journalStore.load();
  }, [bootstrapStore, progressionStore, petStore, journalStore]);

  const items = NAV_ITEMS.filter((item) => !item.adminOnly || bootstrapStore.canManageContent);

  return (
    // Полноэкранный текстурный фон (.pq-root), по центру — колонка фиксированной
    // ширины. Нав — часть колонки (sticky), а не viewport, поэтому всегда
    // выровнен с контентом и одинаков на всех экранах и на десктопе.
    <div className="pq-root flex min-h-dvh justify-center">
      <div className="relative flex min-h-dvh w-full max-w-md flex-col md:shadow-2xl md:ring-1 md:ring-black/5">
        <main className="flex-1 px-5 pb-4 pt-6">
          <VerificationBanner />
          {children}
        </main>

        {showNav ? (
        <nav className="sticky bottom-0 z-30 px-3 pb-[calc(0.625rem+env(safe-area-inset-bottom))] pt-1">
          <div className="paper-card flex w-full items-center justify-between gap-1 px-2 py-2">
            {items.map((item) => {
              const active = isActive(location.pathname, item.segment);
              return (
                <button
                  key={item.segment || 'home'}
                  onClick={() => navigate(segmentPath(item.segment))}
                  aria-label={item.label}
                  aria-current={active ? 'page' : undefined}
                  className="relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl px-1 py-1.5"
                >
                  <span
                    className={`grid h-10 w-10 place-items-center rounded-2xl text-lg transition-all ${
                      active
                        ? 'bg-orange-reward text-primary-foreground shadow-[0_4px_0_-1px_oklch(0.55_0.15_55)]'
                        : 'bg-transparent text-brown-ink/70'
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span className={`text-[10px] font-bold ${active ? 'text-orange-reward' : 'text-brown-ink/60'}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
        ) : null}
      </div>
    </div>
  );
});
