import { messageForCode } from './errorMessages';

export class ApiError extends Error {
  readonly code: string;
  readonly status: number | null;

  constructor(code: string, status: number | null = null) {
    super(messageForCode(code));
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}
