import mongoose from 'mongoose';

const usageLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    apiKeyId: { type: mongoose.Schema.Types.ObjectId, ref: 'ApiKey' },
    source: { type: String, enum: ['api', 'playground'], required: true },
    requestedModel: String,
    provider: String,
    model: String,
    status: { type: String, enum: ['success', 'error'], required: true },
    fallbackUsed: { type: Boolean, default: false },
    attempts: { type: Array, default: [] },
    promptTokens: { type: Number, default: 0 },
    completionTokens: { type: Number, default: 0 },
    totalTokens: { type: Number, default: 0 },
    latencyMs: Number,
    error: String,
    createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 90 }, // auto-delete after 90 days
  },
  { versionKey: false }
);

usageLogSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.models.UsageLog || mongoose.model('UsageLog', usageLogSchema);
