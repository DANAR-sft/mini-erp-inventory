import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL;

export const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

export interface ApiProblemDetails {
  status?: number;
  title?: string;
  detail?: string;
}

export function extractApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiProblemDetails>(error)) {
    const problem = error.response?.data;
    if (problem?.detail) {
      return problem.detail;
    }
    if (error.response?.status === 409) {
      return 'Konflik konkurensi: Data baru saja diubah oleh pengguna lain. Silakan muat ulang.';
    }
    if (!error.response) {
      return 'Tidak dapat terhubung ke server backend. Pastikan API .NET sedang berjalan.';
    }
  }
  return 'Terjadi kesalahan yang tidak terduga.';
}
