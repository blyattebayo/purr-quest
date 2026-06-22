import { useParams } from 'react-router-dom';
import { SessionPlayer } from '../features/session/components/SessionPlayer';

/**
 * Обёртка плеера. key={id} гарантирует свежее локальное состояние при смене
 * попытки — таймеры и поля не наследуются от прошлой (QA-02).
 */
export function AttemptPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const id = Number(attemptId);

  if (!Number.isFinite(id) || id <= 0) {
    return <p className="mt-8 text-center text-sm text-brown-ink/60">Попытка не найдена.</p>;
  }

  return <SessionPlayer key={id} attemptId={id} />;
}
