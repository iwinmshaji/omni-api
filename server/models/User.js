import mongoose from 'mongoose';
import { PROVIDER_IDS } from '../../shared/catalog.js';
import { decrypt } from '../lib/crypto.js';

const providerKeySchema = new mongoose.Schema(
  {
    provider: { type: String, enum: PROVIDER_IDS, required: true },
    encryptedKey: { type: String, required: true },
    last4: String,
    status: { type: String, enum: ['untested', 'ok', 'error'], default: 'untested' },
    lastError: String,
    testedAt: Date,
  },
  { _id: false, timestamps: true }
);

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    displayName: { type: String, required: true },
    accessTokenHash: { type: String, required: true, index: true },
    providerKeys: { type: [providerKeySchema], default: [] },
    settings: {
      fallbackEnabled: { type: Boolean, default: true },
      fallbackOrder: { type: [String], default: () => [...PROVIDER_IDS] },
      defaultModel: { type: String, default: 'auto' },
    },
  },
  { timestamps: true }
);

userSchema.methods.getProviderKey = function (provider) {
  const entry = this.providerKeys.find((k) => k.provider === provider);
  return entry ? decrypt(entry.encryptedKey) : null;
};

userSchema.methods.toPublic = function () {
  return {
    id: this._id,
    username: this.displayName,
    handle: this.username,
    createdAt: this.createdAt,
    settings: {
      fallbackEnabled: this.settings.fallbackEnabled,
      fallbackOrder: this.settings.fallbackOrder,
      defaultModel: this.settings.defaultModel,
    },
    providers: PROVIDER_IDS.map((provider) => {
      const k = this.providerKeys.find((x) => x.provider === provider);
      return {
        provider,
        connected: Boolean(k),
        last4: k?.last4 || null,
        status: k?.status || null,
        lastError: k?.lastError || null,
        testedAt: k?.testedAt || null,
        updatedAt: k?.updatedAt || null,
      };
    }),
  };
};

export default mongoose.models.User || mongoose.model('User', userSchema);
