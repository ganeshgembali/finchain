import type { Logger } from 'pino';
import { AppError } from '../../shared/errors.js';
import { mlPredictionSchema, type MlClient, type MlFeatures, type MlPrediction } from './ml.types.js';

export interface MlClientOptions {
  baseUrl: string;
  token: string;
  timeoutMs: number;
  logger: Logger;
  /** Injectable for tests. Defaults to the global fetch. */
  fetchImpl?: typeof fetch;
}

const unavailable = () =>
  new AppError(503, 'ML_UNAVAILABLE', 'The risk assessment service is currently unavailable');

/**
 * Server-side HTTP client for the Python ML service. Browsers never reach the ML service:
 * they call the Express API, which calls this client with the shared service token.
 * Error messages never include the URL, token or the borrower's inputs.
 */
export function createMlClient(opts: MlClientOptions): MlClient {
  const base = opts.baseUrl.replace(/\/+$/, '');
  const doFetch = opts.fetchImpl ?? fetch;

  return {
    async predict(features: MlFeatures, o: { requestId?: string } = {}): Promise<MlPrediction> {
      let res: Response;
      try {
        res = await doFetch(`${base}/predict`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: `Bearer ${opts.token}`,
            ...(o.requestId ? { 'X-Request-Id': o.requestId } : {}),
          },
          body: JSON.stringify(features),
          signal: AbortSignal.timeout(opts.timeoutMs),
          redirect: 'error',
        });
      } catch (err) {
        const name = (err as { name?: string }).name;
        opts.logger.warn({ reason: name === 'TimeoutError' ? 'timeout' : 'network' }, 'ML service call failed');
        throw unavailable();
      }

      let body: unknown;
      try {
        body = await res.json();
      } catch {
        opts.logger.warn({ status: res.status }, 'ML service returned a non-JSON response');
        throw new AppError(502, 'ML_INVALID_RESPONSE', 'The risk assessment service returned an invalid response');
      }
      const envelope = body as { error?: { code?: string; details?: unknown }; data?: unknown };

      if (!res.ok) {
        opts.logger.warn({ status: res.status, code: envelope?.error?.code }, 'ML service returned an error');
        if (res.status === 400) {
          throw new AppError(422, 'ML_INPUT_REJECTED', 'The risk assessment service rejected the loan inputs', envelope?.error?.details);
        }
        if (res.status === 401 || res.status === 403) {
          throw new AppError(502, 'ML_AUTH_FAILED', 'The risk assessment service rejected this server\'s credentials');
        }
        if (res.status === 503) throw unavailable();
        throw new AppError(502, 'ML_BAD_RESPONSE', 'The risk assessment service failed to process the request');
      }

      const parsed = mlPredictionSchema.safeParse(envelope?.data);
      if (!parsed.success) {
        opts.logger.error({ issues: parsed.error.issues.map((i) => i.path.join('.')) }, 'ML response failed validation');
        throw new AppError(502, 'ML_INVALID_RESPONSE', 'The risk assessment service returned an invalid response');
      }
      return parsed.data;
    },
  };
}
