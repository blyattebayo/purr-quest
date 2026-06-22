import { makeAutoObservable, runInAction } from 'mobx';
import type { PurrQuestApi } from '../../../api/createApi';
import { getApiErrorMessage } from '../../../api/errors';
import type { AssessmentAnswers, AssessmentQuestion, AssessmentResult } from '../../../api/types';
import type { NotificationService } from '../../../shared/services/NotificationService';

/** Опросник и результат ассессмента питомца (Ф3). */
export class AssessmentStore {
  questions: AssessmentQuestion[] = [];
  result: AssessmentResult | null = null;
  loadingQuestions = false;
  submitting = false;
  error: string | null = null;

  constructor(
    private readonly api: PurrQuestApi,
    private readonly notifications: NotificationService,
  ) {
    makeAutoObservable<this, 'api' | 'notifications'>(
      this,
      { api: false, notifications: false },
      { autoBind: true },
    );
  }

  async loadQuestions() {
    if (this.questions.length > 0 || this.loadingQuestions) {
      return;
    }
    this.loadingQuestions = true;
    this.error = null;
    try {
      const questions = await this.api.assessmentQuestions();
      runInAction(() => {
        this.questions = questions;
      });
    } catch (error) {
      const message = getApiErrorMessage(error, 'Не удалось загрузить опросник');
      runInAction(() => {
        this.error = message;
      });
      this.notifications.error(message);
    } finally {
      runInAction(() => {
        this.loadingQuestions = false;
      });
    }
  }

  /** Отправляет ответы активного питомца; возвращает результат (или null). */
  async submit(petId: number, answers: AssessmentAnswers): Promise<AssessmentResult | null> {
    this.submitting = true;
    this.error = null;
    try {
      const result = await this.api.submitAssessment(petId, answers);
      runInAction(() => {
        this.result = result;
      });
      return result;
    } catch (error) {
      const message = getApiErrorMessage(error, 'Не удалось сохранить ассессмент');
      runInAction(() => {
        this.error = message;
      });
      this.notifications.error(message);
      return null;
    } finally {
      runInAction(() => {
        this.submitting = false;
      });
    }
  }

  clearResult(): void {
    this.result = null;
  }
}
