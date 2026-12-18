import { AppError } from '../../../shared/errors.js';
import {
  toProfileDto,
  type BorrowerFinancials,
  type BorrowerProfileRepository,
} from '../types/borrower.types.js';

export function createBorrowerService(profiles: BorrowerProfileRepository) {
  return {
    async getProfile(userId: string) {
      const profile = await profiles.findByUserId(userId);
      if (!profile) throw new AppError(404, 'PROFILE_NOT_FOUND', 'Borrower profile has not been created yet');
      return toProfileDto(profile);
    },

    /** Creates or replaces the caller's profile. `userId` always comes from the session. */
    async saveProfile(userId: string, data: BorrowerFinancials) {
      const { profile, created } = await profiles.upsert(userId, data);
      return { profile: toProfileDto(profile), created };
    },

    findRaw: (userId: string) => profiles.findByUserId(userId),
  };
}

export type BorrowerService = ReturnType<typeof createBorrowerService>;
