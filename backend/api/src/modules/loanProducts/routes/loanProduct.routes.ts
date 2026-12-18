import { Router, type RequestHandler } from 'express';
import { authorize } from '../../../middleware/authenticate.js';
import { validate } from '../../../middleware/validate.js';
import type { createLoanProductController } from '../controller/loanProduct.controller.js';
import {
  createProductBody,
  listProductsQuery,
  patchProductBody,
  productParams,
} from '../validation/loanProduct.validation.js';

export function createLoanProductRouter(
  c: ReturnType<typeof createLoanProductController>,
  authenticate: RequestHandler,
): Router {
  const router = Router();
  router.use(authenticate);
  router.get('/', validate({ query: listProductsQuery }), c.list);
  router.get('/:productId', validate({ params: productParams }), c.get);
  router.post('/', authorize('ADMIN'), validate({ body: createProductBody }), c.create);
  router.patch(
    '/:productId',
    authorize('ADMIN'),
    validate({ params: productParams, body: patchProductBody }),
    c.update,
  );
  return router;
}
