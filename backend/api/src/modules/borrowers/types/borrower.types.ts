export const EMPLOYMENT_TYPES = [
  'SALARIED',
  'SELF_EMPLOYED',
  'SMALL_BUSINESS',
  'MICRO_ENTERPRISE',
  'STUDENT',
  'OTHER',
] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

/** Synthetic financial inputs. Amounts are whole INR per month; scores are 0-100. */
export interface BorrowerFinancials {
  monthlyIncome: number;
  existingMonthlyObligations: number;
  repaymentHistoryScore: number;
  incomeStability: number;
  cashFlowVariability: number;
  employmentOrBusinessType: EmploymentType;
}

export interface BorrowerProfile extends BorrowerFinancials {
  id: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface BorrowerProfileRepository {
  findByUserId(userId: string): Promise<BorrowerProfile | null>;
  /** Creates or replaces the profile of `userId`. `created` is true on first creation. */
  upsert(userId: string, data: BorrowerFinancials): Promise<{ profile: BorrowerProfile; created: boolean }>;
}

export interface BorrowerProfileDto extends BorrowerFinancials {
  id: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export const toProfileDto = (p: BorrowerProfile): BorrowerProfileDto => ({
  id: p.id,
  userId: p.userId,
  monthlyIncome: p.monthlyIncome,
  existingMonthlyObligations: p.existingMonthlyObligations,
  repaymentHistoryScore: p.repaymentHistoryScore,
  incomeStability: p.incomeStability,
  cashFlowVariability: p.cashFlowVariability,
  employmentOrBusinessType: p.employmentOrBusinessType,
  createdAt: p.createdAt.toISOString(),
  updatedAt: p.updatedAt.toISOString(),
});
