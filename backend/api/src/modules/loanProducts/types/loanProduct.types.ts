import type { Page, PageRequest } from '../../../shared/pagination.js';

export const PRODUCT_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export interface LoanProductFields {
  /** Unique human-readable identifier chosen by the admin, e.g. "EDU-LOAN". */
  productId: string;
  name: string;
  description: string;
  minimumAmount: number;
  maximumAmount: number;
  minimumTenureMonths: number;
  maximumTenureMonths: number;
  /** Annual percentage, 0 to 36, at most two decimal places. Demo value only. */
  interestRate: number;
  status: ProductStatus;
}

export interface LoanProduct extends LoanProductFields {
  /** Database id (ObjectId hex). */
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

export type LoanProductPatch = Partial<Omit<LoanProductFields, 'productId'>>;

export interface LoanProductRepository {
  /** Throws DuplicateKeyError('productId') when the identifier exists. */
  create(data: LoanProductFields): Promise<LoanProduct>;
  findByProductId(productId: string): Promise<LoanProduct | null>;
  findManyByIds(ids: string[]): Promise<LoanProduct[]>;
  list(filter: { status?: ProductStatus }, page: PageRequest): Promise<Page<LoanProduct>>;
  update(productId: string, patch: LoanProductPatch): Promise<LoanProduct | null>;
}

export interface LoanProductDto extends LoanProductFields {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export const toProductDto = (p: LoanProduct): LoanProductDto => ({
  id: p.id,
  productId: p.productId,
  name: p.name,
  description: p.description,
  minimumAmount: p.minimumAmount,
  maximumAmount: p.maximumAmount,
  minimumTenureMonths: p.minimumTenureMonths,
  maximumTenureMonths: p.maximumTenureMonths,
  interestRate: p.interestRate,
  status: p.status,
  createdAt: p.createdAt.toISOString(),
  updatedAt: p.updatedAt.toISOString(),
});
