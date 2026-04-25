const express = require('express');
const router = express.Router();
const Mention = require('../models/Mention');

// GET /api/dashboard/:brandId
router.get('/:brandId', async (req, res, next) => {
  try {
    const { brandId } = req.params;
    const matchStage = { $match: { brandId: new (require('mongoose').Types.ObjectId)(brandId) } };

    const [
      totalResult,
      sentimentBreakdown,
      sourceBreakdown,
      topTags,
      mentionsPerDay,
    ] = await Promise.all([
      // Total mentions
      Mention.countDocuments({ brandId }),

      // Sentiment breakdown
      Mention.aggregate([
        matchStage,
        { $group: { _id: '$sentiment', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      // Source breakdown
      Mention.aggregate([
        matchStage,
        { $group: { _id: '$source', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      // Top tags
      Mention.aggregate([
        matchStage,
        { $unwind: '$tags' },
        { $group: { _id: '$tags', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),

      // Mentions per day (last 30 days)
      Mention.aggregate([
        matchStage,
        {
          $match: {
            posted_at: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$posted_at' },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    res.json({
      total: totalResult,
      sentimentBreakdown: sentimentBreakdown.map((s) => ({ label: s._id, count: s.count })),
      sourceBreakdown: sourceBreakdown.map((s) => ({ label: s._id, count: s.count })),
      topTags: topTags.map((t) => ({ tag: t._id, count: t.count })),
      mentionsPerDay: mentionsPerDay.map((d) => ({ date: d._id, count: d.count })),
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
