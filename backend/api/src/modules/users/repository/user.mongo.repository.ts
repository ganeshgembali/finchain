import { DuplicateKeyError, isMongoDuplicateKey } from '../../../shared/errors.js';
import { UserModel } from '../model/user.model.js';
import type { NewUser, User, UserRepository } from '../types/user.types.js';

interface UserRow {
  _id: { toString(): string };
  email: string;
  name: string;
  passwordHash: string;
  role: User['role'];
  status: User['status'];
  failedLoginAttempts?: number;
  lockUntil?: Date | null;
  passwordChangedAt: Date;
  lastLoginAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const toUser = (r: UserRow): User => ({
  id: r._id.toString(),
  email: r.email,
  name: r.name,
  passwordHash: r.passwordHash,
  role: r.role,
  status: r.status,
  failedLoginAttempts: r.failedLoginAttempts ?? 0,
  lockUntil: r.lockUntil ?? null,
  passwordChangedAt: r.passwordChangedAt,
  lastLoginAt: r.lastLoginAt ?? null,
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
});

export class MongoUserRepository implements UserRepository {
  async create(data: NewUser): Promise<User> {
    try {
      const doc = await UserModel.create(data);
      return toUser(doc.toObject() as unknown as UserRow);
    } catch (err) {
      if (isMongoDuplicateKey(err)) throw new DuplicateKeyError('email');
      throw err;
    }
  }

  async findById(id: string): Promise<User | null> {
    if (!/^[a-f0-9]{24}$/i.test(id)) return null;
    const row = await UserModel.findById(id).lean<UserRow>();
    return row ? toUser(row) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await UserModel.findOne({ email: String(email).toLowerCase() }).lean<UserRow>();
    return row ? toUser(row) : null;
  }

  async recordFailedLogin(id: string, maxAttempts: number, lockMs: number): Promise<void> {
    const row = await UserModel.findByIdAndUpdate(
      id,
      { $inc: { failedLoginAttempts: 1 } },
      { returnDocument: 'after' },
    ).lean<UserRow>();
    if (row && (row.failedLoginAttempts ?? 0) >= maxAttempts) {
      await UserModel.updateOne(
        { _id: id },
        { $set: { lockUntil: new Date(Date.now() + lockMs), failedLoginAttempts: 0 } },
      );
    }
  }

  async recordSuccessfulLogin(id: string): Promise<void> {
    await UserModel.updateOne(
      { _id: id },
      { $set: { failedLoginAttempts: 0, lockUntil: null, lastLoginAt: new Date() } },
    );
  }

  async updatePassword(id: string, passwordHash: string): Promise<void> {
    await UserModel.updateOne(
      { _id: id },
      { $set: { passwordHash, passwordChangedAt: new Date(), failedLoginAttempts: 0, lockUntil: null } },
    );
  }
}
