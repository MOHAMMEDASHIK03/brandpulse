const express = require('express');
const router = express.Router();
const Brand = require('../models/Brand');
const Mention = require('../models/Mention');

// ── Demo data generator (runs when a brand is created) ──────────────────────
const sources = ['twitter', 'instagram', 'reddit', 'news'];
const sentiments = ['positive', 'neutral', 'negative'];
const tagPool = ['product','service','quality','support','pricing','shipping','launch','bug','feature','update','review','complaint','praise','comparison','trending'];

const bodyTemplates = {
  positive: [
    'Absolutely loving {brand}! Best purchase I\'ve made all year.',
    '{brand}\'s customer service is incredible. Resolved my issue in minutes.',
    'Just tried {brand} for the first time — wow, exceeded all expectations!',
    'The new {brand} update is amazing. Performance improvements are noticeable.',
    '{brand} keeps getting better. Highly recommend to everyone.',
    'So impressed with {brand}\'s quality. Worth every penny.',
    'Finally found a brand I can trust. {brand} never disappoints!',
    '{brand} is setting the bar high for competitors. Stellar experience.',
    'Five stars for {brand} — they really listen to customer feedback.',
    'Just recommended {brand} to all my friends. Outstanding product!',
  ],
  neutral: [
    'Anyone else using {brand}? Looking for honest reviews.',
    'Just received my {brand} order. Will post a full review soon.',
    '{brand} released a new version today. Checking it out.',
    'Interesting announcement from {brand} this morning.',
    'Has {brand} changed their pricing? Noticed something different.',
    'Comparing {brand} with alternatives. Decisions, decisions...',
    'Reading through {brand}\'s documentation today.',
    '{brand} seems to be updating their platform. Anyone have details?',
    'Signed up for {brand} trial. Will report back in a week.',
    'Attended a {brand} webinar today. Pretty informative.',
  ],
  negative: [
    'Really disappointed with {brand} lately. Standards have dropped.',
    '{brand} support has been unresponsive for 3 days now. Frustrated.',
    'My {brand} order arrived damaged. This keeps happening.',
    'Cancelling my {brand} subscription. Not worth the price anymore.',
    '{brand} seriously needs to fix their app crashes. It\'s embarrassing.',
    'Why is {brand} ignoring customer feedback? Very disappointing.',
    'Had a terrible experience with {brand} today. Won\'t be back.',
    '{brand} keeps raising prices while quality goes down.',
    'Third time contacting {brand} support. Still no resolution.',
    'Save your money — {brand} is not what they advertise.',
  ],
};

const authors = [
  'tech_guru99','sarah_reviews','marketing_mike','daily_shopper',
  'brandwatcher','consumer_report','product_critic','social_news_bot',
  'deal_hunter22','honest_reviews','jane_doe_nyc','john_smith_la',
  'startup_watcher','retail_reporter','digital_nomad42','customer_voice',
];

function randomFrom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randomTags() {
  const count = Math.floor(Math.random() * 4);
  const tags = new Set();
  for (let i = 0; i < count; i++) tags.add(randomFrom(tagPool));
  return [...tags];
}
function randomDate(daysBack = 90) {
  return new Date(Date.now() - Math.floor(Math.random() * daysBack * 24 * 60 * 60 * 1000));
}

async function generateDemoMentions(brand, count = 700) {
  const mentions = [];
  const urlSet = new Set();
  for (let i = 0; i < count; i++) {
    const sentiment = randomFrom(sentiments);
    const source = randomFrom(sources);
    const body = randomFrom(bodyTemplates[sentiment]).replace('{brand}', brand.name);
    let url;
    do {
      url = `https://${source}.com/${brand.name.toLowerCase().replace(/\s+/g, '')}/post-${Math.random().toString(36).slice(2)}-${Date.now() + i}`;
    } while (urlSet.has(url));
    urlSet.add(url);
    mentions.push({
      brandId: brand._id,
      source,
      author: randomFrom(authors),
      body,
      url,
      posted_at: randomDate(90),
      sentiment,
      tags: randomTags(),
    });
  }
  // Insert in batches, ignore duplicates
  const BATCH = 200;
  for (let i = 0; i < mentions.length; i += BATCH) {
    await Mention.insertMany(mentions.slice(i, i + BATCH), { ordered: false }).catch(() => {});
  }
}

// POST /api/brands
router.post('/', async (req, res, next) => {
  try {
    const { name, keywords, seedDemo } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });
    const brand = new Brand({ name, keywords: keywords || [] });
    await brand.save();

    // Auto-generate demo mentions so dashboard is immediately populated
    if (seedDemo !== false) {
      generateDemoMentions(brand, 700).catch((err) =>
        console.error('Demo seed error:', err.message)
      );
    }

    res.status(201).json({ ...brand.toObject(), _seeding: true, message: 'Brand created — demo mentions are being generated in the background (may take ~10 seconds).' });
  } catch (err) {
    next(err);
  }
});

// GET /api/brands
router.get('/', async (req, res, next) => {
  try {
    const brands = await Brand.find().sort({ createdAt: -1 }).lean();
    const brandIds = brands.map((b) => b._id);
    const counts = await Mention.aggregate([
      { $match: { brandId: { $in: brandIds } } },
      { $group: { _id: '$brandId', count: { $sum: 1 } } },
    ]);
    const countMap = {};
    counts.forEach((c) => { countMap[c._id.toString()] = c.count; });
    const result = brands.map((b) => ({
      ...b,
      mentionCount: countMap[b._id.toString()] || 0,
    }));
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// PUT /api/brands/:id
router.put('/:id', async (req, res, next) => {
  try {
    const { name, keywords } = req.body;
    const brand = await Brand.findByIdAndUpdate(
      req.params.id,
      { name, keywords },
      { new: true, runValidators: true }
    );
    if (!brand) return res.status(404).json({ error: 'Brand not found' });
    res.json(brand);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/brands/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const brand = await Brand.findByIdAndDelete(req.params.id);
    if (!brand) return res.status(404).json({ error: 'Brand not found' });
    await Mention.deleteMany({ brandId: req.params.id });
    res.json({ message: 'Brand and associated mentions deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;