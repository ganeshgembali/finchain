import { model, Schema } from 'mongoose';

const lenderProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    institutionName: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
  },
  { timestamps: true, collection: 'lenderProfiles' },
);

export const LenderProfileModel = model('LenderProfile', lenderProfileSchema);
