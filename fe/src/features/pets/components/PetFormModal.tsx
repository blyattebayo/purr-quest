import { useState } from 'react';
import type { PetDto, PetInput } from '../../../api/types';
import { PqButton } from '../../../ui/Button';
import { Modal } from '../../../ui/Modal';

const AVATARS = ['🐱', '🐈', '🐈‍⬛', '😺', '😻', '🐾'];

/**
 * Модалка создания/редактирования питомца — только идентичность
 * (кличка/аватар/возраст). Характер и цели даёт ассессмент (обязателен).
 */
export function PetFormModal({
  initial,
  saving,
  onSubmit,
  onClose,
}: {
  initial?: PetDto;
  saving: boolean;
  onSubmit: (input: PetInput) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [avatar, setAvatar] = useState(initial?.avatar ?? '🐱');
  const [age, setAge] = useState(initial?.age ?? '');

  // Характер/цели приходят из ассессмента — при правке сохраняем как было.
  const submit = () =>
    onSubmit({
      name: name.trim(),
      avatar,
      age: age.trim() || null,
      personality: initial?.personality ?? [],
      goals: initial?.goals ?? [],
    });

  return (
    <Modal
      title={initial ? 'Профиль питомца' : 'Новый питомец'}
      onClose={onClose}
      footer={
        <PqButton block loading={saving} disabled={saving || name.trim() === ''} onClick={submit}>
          {initial ? 'Сохранить' : 'Добавить питомца'}
        </PqButton>
      }
    >
      <Field label="Аватар">
        <div className="flex flex-wrap gap-2">
          {AVATARS.map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={avatar === a}
              onClick={() => setAvatar(a)}
              className={`grid h-12 w-12 place-items-center rounded-2xl text-2xl transition-all ${
                avatar === a ? 'bg-yellow-warm/70 ring-2 ring-orange-reward' : 'bg-ivory'
              }`}
            >
              {a}
            </button>
          ))}
        </div>
      </Field>

      <Field label="Кличка">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Например, Мурзик"
          maxLength={60}
          className="w-full rounded-2xl border border-border bg-ivory px-4 py-3 font-bold outline-none ring-orange-reward focus:ring-2"
        />
      </Field>

      <Field label="Возраст">
        <input
          value={age}
          onChange={(e) => setAge(e.target.value)}
          placeholder="Например, 3 года"
          maxLength={40}
          className="w-full rounded-2xl border border-border bg-ivory px-4 py-3 font-bold outline-none ring-orange-reward focus:ring-2"
        />
      </Field>

      <p className="mt-4 rounded-2xl bg-yellow-warm/25 p-3 text-xs text-brown-ink/65">
        {initial
          ? '🧭 Характер и цели можно обновить через ассессмент питомца.'
          : '🧭 Характер и цели определит короткий ассессмент сразу после создания.'}
      </p>
    </Modal>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mt-4 first:mt-1">
      <div className="mb-2 text-xs font-extrabold uppercase tracking-wider text-brown-ink/60">{label}</div>
      {children}
    </div>
  );
}
