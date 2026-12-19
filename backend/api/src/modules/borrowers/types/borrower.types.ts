export const BUSINESS_TYPES = [
  'PROPRIETORSHIP',
  'PARTNERSHIP',
  'PRIVATE_LIMITED',
  'LLP',
  'PUBLIC_LIMITED',
  'OTHER',
] as const;
export type BusinessType = (typeof BUSINESS_TYPES)[number];

/**
 * Borrower-editable business and financial details (synthetic data in this prototype).
 * Monetary values are whole INR per month. The backend never accepts repayment history,
 * risk results or verification flags from the client.
 */
export interface BorrowerBusinessDetails {
  businessName: string;
  businessType: BusinessType;
  yearsOperating: number | null;
  monthlyRevenue: number;
  monthlyBusinessExpenses: number;
  existingMonthlyEmi: number;
  pan: string | null;
  gstin: string | null;
  udyamRegistrationNumber: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
}

/** Fields that must be known before a profile is usable for loan applications. */
export const REQUIRED_PROFILE_FIELDS = [
  'businessName',
  'businessType',
  'monthlyRevenue',
  'monthlyBusinessExpenses',
  'existingMonthlyEmi',
] as const satisfies readonly (keyof BorrowerBusinessDetails)[];

export interface BorrowerProfile extends BorrowerBusinessDetails {
  id: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

export type BorrowerProfileInput = Partial<BorrowerBusinessDetails> &
  Pick<BorrowerBusinessDetails, (typeof REQUIRED_PROFILE_FIELDS)[number]>;

export interface BorrowerProfileRepository {
  /** Throws DuplicateKeyError('userId') if the user already has a profile. */
  create(userId: string, data: BorrowerProfileInput): Promise<BorrowerProfile>;
  findByUserId(userId: string): Promise<BorrowerProfile | null>;
  findManyByUserIds(userIds: string[]): Promise<BorrowerProfile[]>;
  update(userId: string, patch: Partial<BorrowerBusinessDetails>): Promise<BorrowerProfile | null>;
  deleteByUserId(userId: string): Promise<void>;
}

/** PAN is never returned in full: only the last four characters are shown. */
export const maskPan = (pan: string | null): string | null =>
  pan ? `${'X'.repeat(Math.max(0, pan.length - 4))}${pan.slice(-4)}` : null;

/** A GSTIN embeds the PAN (characters 3-12), so it is masked too. */
export const maskGstin = (gstin: string | null): string | null =>
  gstin ? `${gstin.slice(0, 2)}${'X'.repeat(7)}${gstin.slice(9)}` : null;

export interface BorrowerProfileDto extends Omit<BorrowerBusinessDetails, 'pan' | 'gstin'> {
  id: string;
  userId: string;
  panMasked: string | null;
  gstinMasked: string | null;
  /** monthlyRevenue - monthlyBusinessExpenses: an estimate, not verified income. */
  estimatedMonthlyCashFlow: number;
  createdAt: string;
  updatedAt: string;
}

export const estimatedCashFlow = (p: Pick<BorrowerBusinessDetails, 'monthlyRevenue' | 'monthlyBusinessExpenses'>) =>
  p.monthlyRevenue - p.monthlyBusinessExpenses;

export const toProfileDto = (p: BorrowerProfile): BorrowerProfileDto => {
  const { pan, gstin, createdAt, updatedAt, ...rest } = p;
  return {
    ...rest,
    panMasked: maskPan(pan),
    gstinMasked: maskGstin(gstin),
    estimatedMonthlyCashFlow: estimatedCashFlow(p),
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  };
};
