import { AppError, DuplicateKeyError } from '../../../shared/errors.js';
import { buildPageMeta, type PageRequest } from '../../../shared/pagination.js';
import type { Role } from '../../users/types/user.types.js';
import {
  toProductDto,
  type LoanProductPatch,
  type LoanProductRepository,
  type ProductStatus,
} from '../types/loanProduct.types.js';
import { productRangeIssues } from '../validation/loanProduct.validation.js';
import type { CreateProductBody } from '../validation/loanProduct.validation.js';

export function createLoanProductService(products: LoanProductRepository) {
  return {
    async create(input: CreateProductBody) {
      try {
        return toProductDto(await products.create(input));
      } catch (err) {
        if (err instanceof DuplicateKeyError) {
          throw AppError.conflict('A loan product with this productId already exists', 'PRODUCT_EXISTS');
        }
        throw err;
      }
    },

    /** Only ADMIN may see inactive products. Everyone else gets ACTIVE ones. */
    async list(role: Role, query: PageRequest & { status?: ProductStatus }) {
      const status = role === 'ADMIN' ? query.status : 'ACTIVE';
      const { items, total } = await products.list(status ? { status } : {}, query);
      return { items: items.map(toProductDto), meta: buildPageMeta(query, total) };
    },

    async get(role: Role, productId: string) {
      const product = await products.findByProductId(productId);
      if (!product || (product.status !== 'ACTIVE' && role !== 'ADMIN')) {
        throw AppError.notFound('Loan product not found');
      }
      return toProductDto(product);
    },

    async update(productId: string, patch: LoanProductPatch) {
      const current = await products.findByProductId(productId);
      if (!current) throw AppError.notFound('Loan product not found');
      const issues = productRangeIssues({ ...current, ...patch });
      if (issues.length) {
        throw AppError.validation(issues.map((i) => ({ location: 'body', ...i })));
      }
      const updated = await products.update(productId, patch);
      if (!updated) throw AppError.notFound('Loan product not found');
      return toProductDto(updated);
    },

    findByProductId: (productId: string) => products.findByProductId(productId),
  };
}

export type LoanProductService = ReturnType<typeof createLoanProductService>;
