/** Whole rupees (backend) <-> paise (on-chain uint256). Integer arithmetic only, via BigInt. */
export const PAISE_PER_RUPEE = 100n;

export function rupeesToPaise(rupees: number): bigint {
  if (!Number.isSafeInteger(rupees) || rupees < 0) {
    throw new RangeError('amount must be a non-negative safe integer number of rupees');
  }
  return BigInt(rupees) * PAISE_PER_RUPEE;
}

export function paiseToRupees(paise: bigint): number {
  if (paise < 0n || paise % PAISE_PER_RUPEE !== 0n) throw new RangeError('amount is not a whole number of rupees');
  const rupees = paise / PAISE_PER_RUPEE;
  if (rupees > BigInt(Number.MAX_SAFE_INTEGER)) throw new RangeError('amount exceeds the safe integer range');
  return Number(rupees);
}
