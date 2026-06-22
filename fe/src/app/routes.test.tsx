import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppRoutes } from './routes';

vi.mock('../pages/HomeDashboard', () => ({
  HomeDashboard: () => <div>Home screen</div>,
}));

vi.mock('../pages/PetProfilePage', () => ({
  PetProfilePage: () => <div>Профиль питомца</div>,
}));

function renderStandalone(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

function renderMountedByHost(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/plugins/purr_quest/*" element={<AppRoutes />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('AppRoutes', () => {
  it('рендерит дашборд по относительному пути (автономный режим)', () => {
    renderStandalone('/');
    expect(screen.getByText('Home screen')).toBeInTheDocument();
  });

  it('рендерит дашборд при монтировании хостом по mountPath', () => {
    renderMountedByHost('/plugins/purr_quest');
    expect(screen.getByText('Home screen')).toBeInTheDocument();
  });

  it('рендерит экран по абсолютному пути сегмента', () => {
    renderMountedByHost('/plugins/purr_quest/pets/1');
    expect(screen.getByText('Профиль питомца')).toBeInTheDocument();
  });
});
