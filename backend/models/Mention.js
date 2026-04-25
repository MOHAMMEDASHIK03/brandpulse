const mongoose = require('mongoose');

const mentionSchema = new mongoose.Schema(
  {
    brandId: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand', required: true },
    source: {
      type: String,
      enum: ['twitter', 'instagram', 'reddit', 'news'],
      required: true,
    },
    author: { type: String, trim: true },
    body: { type: String, required: true },
    url: { type: String, required: true, unique: true },
    posted_at: { type: Date, default: Date.now },
    sentiment: {
      type: String,
      enum: ['positive', 'neutral', 'negative'],
      default: 'neutral',
    },
    tags: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

// Indexes for efficient querying
mentionSchema.index({ brandId: 1 });
mentionSchema.index({ sentiment: 1 });
mentionSchema.index({ source: 1 });
mentionSchema.index({ posted_at: -1 });
mentionSchema.index({ body: 'text' });
mentionSchema.index({ brandId: 1, posted_at: -1 });
mentionSchema.index({ brandId: 1, sentiment: 1 });
mentionSchema.index({ brandId: 1, source: 1 });

module.exports = mongoose.model('Mention', mentionSchema);
