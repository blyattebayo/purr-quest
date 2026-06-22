import { Component, type ReactNode } from 'react';
import { PqButton } from '../ui/Button';

type Props = { children: ReactNode };
type State = { hasError: boolean };

/** Локальный error boundary плагина: ошибка рендера не обнуляет микро-приложение. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('[PurrQuest] render error:', error);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="px-5 py-10 text-center">
        <div className="text-5xl">🙀</div>
        <h2 className="mt-3 text-xl font-bold">Что-то пошло не так</h2>
        <p className="mt-1 text-sm text-brown-ink/60">Попробуйте перезагрузить экран.</p>
        <PqButton className="mt-5" onClick={() => this.setState({ hasError: false })}>
          Повторить
        </PqButton>
      </div>
    );
  }
}
