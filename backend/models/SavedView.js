const mongoose = require('mongoose');

const savedViewSchema = new mongoose.Schema(
  {
    brandId: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand', required: true },
    name: { type: String, required: true, trim: true },
    filters: {
      source: { type: String },
      sentiment: { type: String },
      tag: { type: String },
      dateRange: {
        start: { type: Date },
        end: { type: Date },
      },
      search: { type: String },
    },
  },
  { timestamps: true }
);

savedViewSchema.index({ brandId: 1 });

module.exports = mongoose.model('SavedView', savedViewSchema);
