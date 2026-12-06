import mongoose from 'mongoose';

const apiKeySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, maxlength: 60 },
    hash: { type: String, required: true, unique: true },
    prefix: { type: String, required: true }, // first characters, safe to display
    last4: { type: String, required: true },
    requestCount: { type: Number, default: 0 },
    lastUsedAt: Date,
    regeneratedAt: Date,
    revokedAt: Date,
  },
  { timestamps: true }
);

apiKeySchema.methods.toPublic = function () {
  return {
    id: this._id,
    name: this.name,
    preview: `${this.prefix}••••••••${this.last4}`,
    requestCount: this.requestCount,
    lastUsedAt: this.lastUsedAt,
    createdAt: this.createdAt,
    regeneratedAt: this.regeneratedAt,
    revokedAt: this.revokedAt,
    active: !this.revokedAt,
  };
};

export default mongoose.models.ApiKey || mongoose.model('ApiKey', apiKeySchema);
