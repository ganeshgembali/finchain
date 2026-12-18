import { AppError } from '../../../shared/errors.js';
import {
  REQUIRED_PROFILE_FIELDS,
  toProfileDto,
  type BorrowerBusinessDetails,
  type BorrowerProfileInput,
  type BorrowerProfileRepository,
} from '../types/borrower.types.js';

export function createBorrowerService(profiles: BorrowerProfileRepository) {
  return {
    async getProfile(userId: string) {
      const profile = await profiles.findByUserId(userId);
      if (!profile) throw new AppError(404, 'PROFILE_NOT_FOUND', 'Borrower profile has not been created yet');
      return toProfileDto(profile);
    },

    /**
     * Updates the caller's profile (`userId` always comes from the session). Creates it when
     * missing, which requires the core business and financial fields.
     */
    async saveProfile(userId: string, patch: Partial<BorrowerBusinessDetails>) {
      const existing = await profiles.findByUserId(userId);
      if (existing) {
        const updated = await profiles.update(userId, patch);
        if (!updated) throw new AppError(404, 'PROFILE_NOT_FOUND', 'Borrower profile not found');
        return { profile: toProfileDto(updated), created: false };
      }
      const missing = REQUIRED_PROFILE_FIELDS.filter((f) => patch[f] === undefined || patch[f] === null);
      if (missing.length) {
        throw new AppError(
          422,
          'PROFILE_INCOMPLETE',
          'These fields are required to create a profile',
          missing.map((field) => ({ field, message: 'required' })),
        );
      }
      const profile = await profiles.create(userId, patch as BorrowerProfileInput);
      return { profile: toProfileDto(profile), created: true };
    },
  };
}

export type BorrowerService = ReturnType<typeof createBorrowerService>;
