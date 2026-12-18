import { z } from 'zod';

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

/** Query fields shared by every paginated endpoint. */
export const paginationQuery = {
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
};

export interface PageRequest {
  page: number;
  limit: number;
}

export interface PageMeta extends PageRequest {
  total: number;
  totalPages: number;
}

export const buildPageMeta = (req: PageRequest, total: number): PageMeta => ({
  page: req.page,
  limit: req.limit,
  total,
  totalPages: Math.ceil(total / req.limit),
});

export const skipFor = (req: PageRequest) => (req.page - 1) * req.limit;

export interface Page<T> {
  items: T[];
  total: number;
}
