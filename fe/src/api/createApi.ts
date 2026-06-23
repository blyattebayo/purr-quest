import type { PluginHost } from '@polymorph/plugin-sdk';
import { endpoints } from './endpoints';
import type {
  AchievementDto,
  ApiEnvelope,
  AttemptDto,
  AttemptHistoryDto,
  AuthUser,
  BootstrapPayload,
  FinishAttemptInput,
  FinishResponse,
  LoginInput,
  LoginResponse,
  PetDto,
  RegisterInput,
  ResetPasswordInput,
  PetInput,
  PetProfileDto,
  AssessmentAnswers,
  AssessmentQuestion,
  AssessmentResult,
  MetricsPayload,
  ReportDto,
  ProgramDetailDto,
  ProgramSummaryDto,
  EnrollmentDto,
  ProgressionSummary,
} from './types';

/**
 * Тонкий API-клиент плагина поверх нормализованного host.http (всегда { data }).
 * Доменные методы возвращают уже распакованный payload (response.data.data).
 */
const unauthorizedEvent = 'purr_quest:unauthorized';

function notifyUnauthorized(error: unknown): void {
  const status = (error as { response?: { status?: unknown } })?.response?.status;
  if (status === 401 && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(unauthorizedEvent));
  }
}

async function unwrap<T>(request: Promise<{ data: ApiEnvelope<T> }>): Promise<T> {
  try {
    const response = await request;
    return response.data.data;
  } catch (error) {
    notifyUnauthorized(error);
    throw error;
  }
}

async function plain<T>(request: Promise<{ data: T }>): Promise<T> {
  try {
    const response = await request;
    return response.data;
  } catch (error) {
    notifyUnauthorized(error);
    throw error;
  }
}

export { unauthorizedEvent };

export const createApi = (host: PluginHost) => ({
  async login(input: LoginInput): Promise<LoginResponse> {
    const user = await host.http.login(input);
    return { user };
  },
  async register(input: RegisterInput): Promise<LoginResponse> {
    return plain(host.http.post<LoginResponse>(endpoints.authRegister, input));
  },
  async currentUser(): Promise<AuthUser> {
    const user = await host.http.currentUser();
    if (!user) {
      throw {
        response: {
          status: 401,
          data: null,
        },
        message: 'Unauthorized',
      };
    }
    return user as AuthUser;
  },
  async logout(): Promise<void> {
    await host.http.logout();
  },
  async resendVerification(): Promise<void> {
    await host.http.post(endpoints.authResendVerification);
  },
  async forgotPassword(email: string): Promise<void> {
    await host.http.post(endpoints.authForgotPassword, { email });
  },
  async resetPassword(input: ResetPasswordInput): Promise<void> {
    await host.http.post(endpoints.authResetPassword, input);
  },
  async bootstrap(): Promise<BootstrapPayload> {
    return unwrap(host.http.get<ApiEnvelope<BootstrapPayload>>(endpoints.bootstrap));
  },
  async startAttempt(input: { programCode: string; stageCode: string; blockCode: string }): Promise<AttemptDto> {
    return unwrap(host.http.post<ApiEnvelope<AttemptDto>>(endpoints.attempts, input));
  },
  async getAttempt(id: number): Promise<AttemptDto> {
    return unwrap(host.http.get<ApiEnvelope<AttemptDto>>(endpoints.attempt(id)));
  },
  async finishAttempt(id: number, payload: FinishAttemptInput): Promise<FinishResponse> {
    return unwrap(host.http.post<ApiEnvelope<FinishResponse>>(endpoints.attemptFinish(id), payload));
  },
  async attemptHistory(petId?: number): Promise<AttemptHistoryDto[]> {
    const url = petId ? endpoints.petAttemptHistory(petId) : endpoints.attemptHistory;
    return unwrap(host.http.get<ApiEnvelope<AttemptHistoryDto[]>>(url));
  },
  async updateAttemptNote(id: number, journalNote: string): Promise<AttemptHistoryDto> {
    return unwrap(host.http.put<ApiEnvelope<AttemptHistoryDto>>(endpoints.attemptNote(id), { journalNote }));
  },
  async programs(): Promise<ProgramSummaryDto[]> {
    return unwrap(host.http.get<ApiEnvelope<ProgramSummaryDto[]>>(endpoints.programs));
  },
  async program(code: string): Promise<ProgramDetailDto> {
    return unwrap(host.http.get<ApiEnvelope<ProgramDetailDto>>(endpoints.program(code)));
  },
  async enrollProgram(code: string): Promise<EnrollmentDto> {
    return unwrap(host.http.post<ApiEnvelope<EnrollmentDto>>(endpoints.programEnroll(code)));
  },
  async assessmentQuestions(): Promise<AssessmentQuestion[]> {
    return unwrap(host.http.get<ApiEnvelope<AssessmentQuestion[]>>(endpoints.assessmentQuestions));
  },
  async petAssessment(petId: number): Promise<AssessmentResult | null> {
    return unwrap(host.http.get<ApiEnvelope<AssessmentResult | null>>(endpoints.petAssessment(petId)));
  },
  async submitAssessment(petId: number, answers: AssessmentAnswers): Promise<AssessmentResult> {
    return unwrap(host.http.post<ApiEnvelope<AssessmentResult>>(endpoints.petAssessment(petId), { answers }));
  },
  async petMetrics(petId: number): Promise<MetricsPayload> {
    return unwrap(host.http.get<ApiEnvelope<MetricsPayload>>(endpoints.petMetrics(petId)));
  },
  async logMetric(petId: number, metricCode: string, value: number): Promise<MetricsPayload> {
    return unwrap(host.http.post<ApiEnvelope<MetricsPayload>>(endpoints.petMetrics(petId), { metricCode, value }));
  },
  async petReport(petId: number): Promise<ReportDto> {
    return unwrap(host.http.get<ApiEnvelope<ReportDto>>(endpoints.petReport(petId)));
  },
  async progression(): Promise<ProgressionSummary> {
    return unwrap(host.http.get<ApiEnvelope<ProgressionSummary>>(endpoints.progression));
  },
  async achievements(): Promise<AchievementDto[]> {
    return unwrap(host.http.get<ApiEnvelope<AchievementDto[]>>(endpoints.achievements));
  },
  async pets(): Promise<PetDto[]> {
    return unwrap(host.http.get<ApiEnvelope<PetDto[]>>(endpoints.pets));
  },
  async petProfile(id: number): Promise<PetProfileDto> {
    return unwrap(host.http.get<ApiEnvelope<PetProfileDto>>(endpoints.petProfile(id)));
  },
  async createPet(input: PetInput): Promise<PetDto> {
    return unwrap(host.http.post<ApiEnvelope<PetDto>>(endpoints.pets, input));
  },
  async updatePet(id: number, input: PetInput): Promise<PetDto> {
    return unwrap(host.http.put<ApiEnvelope<PetDto>>(endpoints.pet(id), input));
  },
  async activatePet(id: number): Promise<PetDto> {
    return unwrap(host.http.post<ApiEnvelope<PetDto>>(endpoints.petActivate(id)));
  },
  async deletePet(id: number): Promise<void> {
    try {
      await host.http.delete(endpoints.pet(id));
    } catch (error) {
      notifyUnauthorized(error);
      throw error;
    }
  },
});

export type PurrQuestApi = ReturnType<typeof createApi>;
