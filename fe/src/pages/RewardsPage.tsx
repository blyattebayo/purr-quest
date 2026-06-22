import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';
import { useStore } from '../app/stores/StoreContext';
import { PageHeader } from '../ui/PageHeader';
import { PaperCard } from '../ui/PaperCard';
import { Sticker } from '../ui/Sticker';
import { glyph } from '../ui/glyph';

/** Альбом стикеров активного питомца (заработанные/закрытые). */
export const RewardsPage = observer(function RewardsPage() {
  const { achievementStore, petStore } = useStore();

  useEffect(() => {
    void achievementStore.load();
  }, [achievementStore]);

  const pet = petStore.activePet;

  return (
    <div>
      <PageHeader
        eyebrow="Коллекция"
        title="Альбом стикеров"
        right={
          <Sticker color="orange" rotate={4}>
            {achievementStore.earnedCount} / {achievementStore.album.length}
          </Sticker>
        }
      />

      <PaperCard tape wobble={1} className="mt-5 p-5">
        <p className="text-center text-xs font-extrabold uppercase tracking-wider text-brown-ink/60">
          ✿ Коллекция · {pet?.name ?? 'питомца'} ✿
        </p>

        <div className="mt-4 grid grid-cols-3 gap-3">
          {achievementStore.album.map((a, i) => (
            <div
              key={a.code}
              title={a.description}
              style={{ transform: `rotate(${i % 3 === 0 ? -4 : i % 3 === 1 ? 0 : 3}deg)` }}
              className={`flex flex-col items-center gap-1 rounded-2xl border-2 border-dashed p-3 text-center ${
                a.earned ? 'border-ivory bg-yellow-warm/40 shadow-[0_4px_0_-1px_oklch(0.85_0.03_75)]' : 'border-beige/60 bg-beige/15'
              }`}
            >
              <span
                className={`grid h-12 w-12 place-items-center rounded-full bg-ivory text-2xl shadow-[0_0_0_3px_oklch(0.85_0.03_75_/_0.5)] ${
                  a.earned ? '' : 'opacity-30 grayscale'
                }`}
              >
                {a.earned ? glyph(a.emoji) : '?'}
              </span>
              <p className={`text-[11px] font-extrabold ${a.earned ? 'text-brown-ink/80' : 'text-brown-ink/45'}`}>
                {a.title}
              </p>
              {!a.earned && a.description ? (
                <p className="text-[9px] leading-tight text-brown-ink/35">{a.description}</p>
              ) : null}
            </div>
          ))}
        </div>
      </PaperCard>

      <PaperCard className="mt-5 flex items-start gap-3 bg-yellow-warm/35 p-4">
        <span className="text-2xl">🎁</span>
        <div>
          <p className="text-sm font-bold">Завершайте квесты, чтобы открывать стикеры</p>
          <p className="text-xs text-brown-ink/65">Каждый стикер — за маленькую спокойную победу.</p>
        </div>
      </PaperCard>
    </div>
  );
});
