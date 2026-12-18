export interface LenderProfile {
  id: string;
  userId: string;
  institutionName: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface LenderProfileRepository {
  create(userId: string, data: { institutionName: string }): Promise<LenderProfile>;
  findByUserId(userId: string): Promise<LenderProfile | null>;
  deleteByUserId(userId: string): Promise<void>;
}

export interface LenderProfileDto {
  id: string;
  userId: string;
  institutionName: string;
  createdAt: string;
  updatedAt: string;
}

export const toLenderProfileDto = (p: LenderProfile): LenderProfileDto => ({
  id: p.id,
  userId: p.userId,
  institutionName: p.institutionName,
  createdAt: p.createdAt.toISOString(),
  updatedAt: p.updatedAt.toISOString(),
});
