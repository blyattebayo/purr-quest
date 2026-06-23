import { createStubHost } from '@polymorph/plugin-sdk';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { RootStore } from '../app/stores/RootStore';
import { StoreProvider } from '../app/stores/StoreContext';
import { HomeDashboard } from '../pages/HomeDashboard';
import { AppShell } from './AppShell';

/** Дымовой тест рестайла: оболочка и дашборд монтируются без ошибок. */
function renderShell({ withPet = true }: { withPet?: boolean } = {}) {
  const store = new RootStore(createStubHost());
  if (withPet) {
    store.petStore.pets = [
      { id: 1, name: 'Мурзик', avatar: '🐱', age: null, personality: [], goals: [], isActive: true },
    ];
  }
  render(
    <StoreProvider store={store}>
      <MemoryRouter initialEntries={['/plugins/purr_quest']}>
        <AppShell>
          <HomeDashboard />
        </AppShell>
      </MemoryRouter>
    </StoreProvider>,
  );
}

describe('AppShell (рестайл)', () => {
  it('рендерит нижнюю таб-навигацию при наличии питомца', () => {
    renderShell();
    expect(screen.getByText('Главная')).toBeInTheDocument();
    expect(screen.getByText('Программы')).toBeInTheDocument();
    expect(screen.getByText('Прогресс')).toBeInTheDocument();
    expect(screen.getByText('Награды')).toBeInTheDocument();
  });

  it('скрывает навигацию, пока нет ни одного питомца', () => {
    renderShell({ withPet: false });
    expect(screen.queryByText('Главная')).not.toBeInTheDocument();
  });

  it('рендерит дашборд со скрапбук-блоками', () => {
    renderShell();
    expect(screen.getByText(/Добр(ое|ый)|Доброй/)).toBeInTheDocument(); // приветствие по времени суток
    expect(screen.getByText('Сегодня')).toBeInTheDocument();
  });
});
