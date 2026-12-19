import { model, Schema } from 'mongoose';

const hex32 = /^0x[0-9a-fA-F]{64}$/;

const errorSchema = new Schema(
  { code: { type: String, required: true, maxlength: 64 }, message: { type: String, required: true, maxlength: 500 } },
  { _id: false },
);

const operationFields = {
  status: { type: String, enum: ['PENDING', 'CONFIRMED', 'FAILED'], required: true },
  operationId: { type: String, required: true },
  hash: { type: String, required: true, match: hex32 },
  salt: { type: String, required: true, match: hex32 },
  snapshot: { type: Schema.Types.Mixed, required: true },
  amountPaise: { type: String, required: true, match: /^\d+$/ },
  transactionHash: { type: String, default: null, match: hex32 },
  blockNumber: { type: Number, default: null, min: 0 },
  confirmedAt: { type: Date, default: null },
  error: { type: errorSchema, default: null },
  attempts: { type: Number, required: true, min: 0 },
  updatedAt: { type: Date, required: true },
};

const applicationSchema = new Schema(operationFields, { _id: false, minimize: false });
const decisionSchema = new Schema(
  {
    ...operationFields,
    decision: { type: Number, enum: [1, 2], required: true },
    lenderIdentityHash: { type: String, required: true, match: hex32 },
  },
  { _id: false, minimize: false },
);

/**
 * Blockchain audit metadata, one document per loan. Kept outside loanApplications so that
 * anchoring never changes the loan's version (used for optimistic concurrency) and so salts
 * and snapshots can never leak through loan responses.
 */
const loanBlockchainRecordSchema = new Schema(
  {
    loanId: { type: Schema.Types.ObjectId, ref: 'LoanApplication', required: true, unique: true },
    loanReference: { type: String, required: true, match: hex32 },
    chainId: { type: Number, required: true },
    contractAddress: { type: String, required: true, match: /^0x[0-9a-fA-F]{40}$/ },
    application: { type: applicationSchema, default: null },
    decision: { type: decisionSchema, default: null },
  },
  { timestamps: true, collection: 'loanBlockchainRecords', minimize: false },
);

export const LoanBlockchainRecordModel = model('LoanBlockchainRecord', loanBlockchainRecordSchema);
