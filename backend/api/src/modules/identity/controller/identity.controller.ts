import type { RequestHandler } from 'express';
import { sendSuccess } from '../../../shared/response.js';
import type { IdentityService } from '../service/identity.service.js';
import type { VerifyIdentityBody } from '../validation/identity.validation.js';

export function createIdentityController(service: IdentityService) {
  const getCredential: RequestHandler = async (req, res) => {
    sendSuccess(res, await service.getCredentialForSubject(req.auth!.userId));
  };

  const getStatus: RequestHandler = async (req, res) => {
    sendSuccess(res, await service.getStatus(req.auth!.userId));
  };

  const verify: RequestHandler = async (req, res) => {
    const body = req.body as VerifyIdentityBody;
    const result =
      'credentialId' in body
        ? await service.verifyById(body.credentialId)
        : await service.verifyPresented(body.credential);
    sendSuccess(res, result, 200, result.valid ? 'Credential is valid' : 'Credential is NOT valid');
  };

  return { getCredential, getStatus, verify };
}
