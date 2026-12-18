import type { RequestHandler } from 'express';
import type { BlockchainService } from '../../../integrations/blockchain/blockchain.service.js';
import { sendSuccess } from '../../../shared/response.js';

export function createBlockchainController(service: BlockchainService) {
  const status: RequestHandler = async (req, res) => {
    sendSuccess(res, await service.getLoanBlockchainStatus(req.auth!, res.locals.validated.params.loanId));
  };
  const retry: RequestHandler = async (req, res) => {
    const result = await service.retryBlockchainOperation(req.auth!, res.locals.validated.params.loanId);
    sendSuccess(res, result, 200, 'Blockchain retry processed');
  };
  return { status, retry };
}
