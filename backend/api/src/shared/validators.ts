import { z } from 'zod';

export const MAX_AMOUNT_INR = 100_000_000; // ₹10 crore, an upper sanity bound for the prototype

/** Whole-rupee amount. Rejects decimals, negatives, NaN and unsafe integers. */
export const inrAmount = (min = 1, max = MAX_AMOUNT_INR) =>
  z.number({ error: 'must be a number' }).int('must be a whole number of rupees').min(min).max(max);

export const score0to100 = z
  .number({ error: 'must be a number' })
  .min(0, 'must be between 0 and 100')
  .max(100, 'must be between 0 and 100');

export const objectIdString = z.string().regex(/^[a-fA-F0-9]{24}$/, 'must be a valid id');

export const isoDateTime = z.iso.datetime({ message: 'must be an ISO 8601 UTC timestamp' });
