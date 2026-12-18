import { IdentityCredentialModel } from '../model/identityCredential.model.js';
import type {
  CredentialRecord,
  CredentialRepository,
  NewCredential,
} from '../types/identity.types.js';

interface Row extends Omit<CredentialRecord, 'subject' | 'revokedAt' | 'revocationReason'> {
  subject: { toString(): string };
  revokedAt?: Date | null;
  revocationReason?: string | null;
}

const toRecord = (r: Row): CredentialRecord => ({
  credentialId: r.credentialId,
  subject: r.subject.toString(),
  subjectRole: r.subjectRole,
  issuer: r.issuer,
  issuedAt: r.issuedAt,
  expiresAt: r.expiresAt,
  keyId: r.keyId,
  signature: r.signature,
  status: r.status,
  revokedAt: r.revokedAt ?? null,
  revocationReason: r.revocationReason ?? null,
});

export class MongoCredentialRepository implements CredentialRepository {
  async create(data: NewCredential): Promise<CredentialRecord> {
    const doc = await IdentityCredentialModel.create(data);
    return toRecord(doc.toObject() as unknown as Row);
  }

  async findByCredentialId(credentialId: string): Promise<CredentialRecord | null> {
    const r = await IdentityCredentialModel.findOne({ credentialId: String(credentialId) }).lean<Row>();
    return r ? toRecord(r) : null;
  }

  async findLatestBySubject(subject: string): Promise<CredentialRecord | null> {
    const r = await IdentityCredentialModel.findOne({ subject })
      .sort({ issuedAt: -1 })
      .lean<Row>();
    return r ? toRecord(r) : null;
  }

  async revoke(credentialId: string, reason: string): Promise<CredentialRecord | null> {
    const r = await IdentityCredentialModel.findOneAndUpdate(
      { credentialId: String(credentialId) },
      { $set: { status: 'REVOKED', revokedAt: new Date(), revocationReason: reason } },
      { returnDocument: 'after' },
    ).lean<Row>();
    return r ? toRecord(r) : null;
  }
}
