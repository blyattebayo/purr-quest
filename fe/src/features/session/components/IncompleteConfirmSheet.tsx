import { Modal } from '../../../ui/Modal';
import { PqButton } from '../../../ui/Button';

/**
 * Подтверждение завершения, когда отмечены не все шаги. Вынесен из SessionPlayer
 * (F3), на общей ui/Modal (Esc + aria-modal).
 */
export function IncompleteConfirmSheet({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  return (
    <Modal
      title="Не все шаги отмечены"
      onClose={onCancel}
      footer={
        <div className="grid grid-cols-2 gap-3">
          <PqButton variant="secondary" onClick={onCancel}>
            Вернуться
          </PqButton>
          <PqButton onClick={onConfirm}>Записать</PqButton>
        </div>
      }
    >
      <p className="text-sm text-brown-ink/70">
        Можно записать честный результат сейчас или вернуться и отметить оставшиеся шаги.
      </p>
    </Modal>
  );
}
