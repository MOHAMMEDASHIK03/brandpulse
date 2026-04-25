const express = require('express');
const router = express.Router();
const Mention = require('../models/Mention');
const { stringify } = require('csv-stringify');

// Build filter query from request params
function buildQuery(params) {
  const { brandId, source, sentiment, tag, startDate, endDate, search } = params;
  const query = {};

  if (brandId) query.brandId = brandId;
  if (source) query.source = source;
  if (sentiment) query.sentiment = sentiment;
  if (tag) query.tags = { $in: [tag] };
  if (startDate || endDate) {
    query.posted_at = {};
    if (startDate) query.posted_at.$gte = new Date(startDate);
    if (endDate) query.posted_at.$lte = new Date(endDate);
  }
  if (search) {
    query.$or = [
      { body: { $regex: search, $options: 'i' } },
      { author: { $regex: search, $options: 'i' } },
    ];
  }
  return query;
}

// POST /api/mentions
router.post('/', async (req, res, next) => {
  try {
    const mention = new Mention(req.body);
    await mention.save();
    res.status(201).json(mention);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'Duplicate URL - mention already exists' });
    }
    next(err);
  }
});

// GET /api/mentions/export - MUST be before /:id
router.get('/export', async (req, res, next) => {
  try {
    const query = buildQuery(req.query);
    const mentions = await Mention.find(query)
      .sort({ posted_at: -1 })
      .limit(10000)
      .lean();

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="mentions.csv"');

    const stringifier = stringify({
      header: true,
      columns: ['id', 'source', 'author', 'body', 'url', 'posted_at', 'sentiment', 'tags'],
    });

    stringifier.pipe(res);
    mentions.forEach((m) => {
      stringifier.write({
        id: m._id.toString(),
        source: m.source,
        author: m.author || '',
        body: m.body,
        url: m.url,
        posted_at: m.posted_at ? m.posted_at.toISOString() : '',
        sentiment: m.sentiment,
        tags: (m.tags || []).join(', '),
      });
    });
    stringifier.end();
  } catch (err) {
    next(err);
  }
});

// POST /api/mentions/bulk
router.post('/bulk', async (req, res, next) => {
  try {
    const records = req.body;
    if (!Array.isArray(records)) {
      return res.status(400).json({ error: 'Body must be a JSON array' });
    }

    let added = 0;
    let skipped = 0;
    let failed = 0;

    const BATCH_SIZE = 200;
    for (let i = 0; i < records.length; i += BATCH_SIZE) {
      const batch = records.slice(i, i + BATCH_SIZE);
      const ops = batch.map((record) => ({
        insertOne: { document: record },
      }));

      try {
        const result = await Mention.bulkWrite(ops, { ordered: false });
        added += result.insertedCount;
      } catch (bulkErr) {
        if (bulkErr.writeErrors) {
          bulkErr.writeErrors.forEach((e) => {
            if (e.code === 11000) skipped++;
            else failed++;
          });
          added += bulkErr.result?.nInserted || 0;
        } else {
          failed += batch.length;
        }
      }
    }

    res.json({ added, skipped, failed, total: records.length });
  } catch (err) {
    next(err);
  }
});

// GET /api/mentions
router.get('/', async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const query = buildQuery(req.query);

    const [mentions, total] = await Promise.all([
      Mention.find(query).sort({ posted_at: -1 }).skip(skip).limit(limitNum).lean(),
      Mention.countDocuments(query),
    ]);

    res.json({
      mentions,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/mentions/:id
router.get('/:id', async (req, res, next) => {
  try {
    const mention = await Mention.findById(req.params.id).lean();
    if (!mention) return res.status(404).json({ error: 'Mention not found' });
    res.json(mention);
  } catch (err) {
    next(err);
  }
});

// PUT /api/mentions/:id
router.put('/:id', async (req, res, next) => {
  try {
    const mention = await Mention.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!mention) return res.status(404).json({ error: 'Mention not found' });
    res.json(mention);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/mentions/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const mention = await Mention.findByIdAndDelete(req.params.id);
    if (!mention) return res.status(404).json({ error: 'Mention not found' });
    res.json({ message: 'Mention deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
