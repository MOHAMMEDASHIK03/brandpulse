require('dotenv').config();
const mongoose = require('mongoose');
const Brand = require('./models/Brand');
const Mention = require('./models/Mention');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/brandpulse';

const sources = ['twitter', 'instagram', 'reddit', 'news'];
const sentiments = ['positive', 'neutral', 'negative'];
const tagPool = [
  'product', 'service', 'quality', 'support', 'pricing', 'shipping',
  'launch', 'bug', 'feature', 'update', 'review', 'complaint', 'praise',
  'comparison', 'trending', 'viral', 'campaign', 'partnership',
];

const sampleBodies = {
  positive: [
    'Absolutely loving {brand}! Best purchase I\'ve made all year.',
    '{brand}\'s customer service is incredible. They resolved my issue in minutes.',
    'Just tried {brand} for the first time — wow, exceeded all expectations!',
    'The new {brand} update is amazing. Performance improvements are noticeable.',
    '{brand} keeps getting better. Highly recommend to everyone.',
    'So impressed with {brand}\'s quality. Worth every penny.',
    'Finally found a brand I can trust. {brand} never disappoints!',
    '{brand} is setting the bar high for competitors. Stellar experience.',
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
  ],
};

const authors = [
  'tech_guru99', 'sarah_reviews', 'marketing_mike', 'daily_shopper',
  'brandwatcher', 'consumer_report', 'product_critic', 'social_news_bot',
  'deal_hunter22', 'honest_reviews', 'jane_doe_nyc', 'john_smith_la',
  'startup_watcher', 'retail_reporter', 'digital_nomad42', 'customer_voice',
  'tech_daily', 'brand_buzz', 'review_queen', 'opinion_matters',
];

function randomFrom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomTags() {
  const count = Math.floor(Math.random() * 4);
  const tags = new Set();
  for (let i = 0; i < count; i++) tags.add(randomFrom(tagPool));
  return [...tags];
}

function randomDate(daysBack = 90) {
  const now = Date.now();
  const offset = Math.floor(Math.random() * daysBack * 24 * 60 * 60 * 1000);
  return new Date(now - offset);
}

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected to MongoDB');

  // Clear existing data
  await Promise.all([Brand.deleteMany({}), Mention.deleteMany({})]);
  console.log('🗑️  Cleared existing data');

  // Create brands
  const brandData = [
  { name: 'Nike', keywords: ['nike', '#nike', 'justdoit'] },
  { name: 'Apple', keywords: ['apple', '#apple', 'iphone'] },
  { name: 'Tesla', keywords: ['tesla', '#tesla', 'elon'] },
];

  const brands = await Brand.insertMany(brandData);
  console.log(`✅ Created ${brands.length} brands`);

  // Generate mentions
  const allMentions = [];
  const urlSet = new Set();

  const mentionsPerBrand = 700; // ~2100 total

  for (const brand of brands) {
    for (let i = 0; i < mentionsPerBrand; i++) {
      const sentiment = randomFrom(sentiments);
      const source = randomFrom(sources);
      const author = randomFrom(authors);
      const postedAt = randomDate(90);
      const bodyTemplate = randomFrom(sampleBodies[sentiment]);
      const body = bodyTemplate.replace('{brand}', brand.name);

      // Unique URL
      let url;
      do {
        const ts = Date.now() + Math.random();
        url = `https://${source}.com/${brand.name.toLowerCase().replace(/\s/g, '')}/post-${Math.random().toString(36).slice(2)}-${ts}`;
      } while (urlSet.has(url));
      urlSet.add(url);

      allMentions.push({
        brandId: brand._id,
        source,
        author,
        body,
        url,
        posted_at: postedAt,
        sentiment,
        tags: randomTags(),
      });
    }
  }

  // Batch insert
  const BATCH = 500;
  let inserted = 0;
  for (let i = 0; i < allMentions.length; i += BATCH) {
    const batch = allMentions.slice(i, i + BATCH);
    await Mention.insertMany(batch, { ordered: false });
    inserted += batch.length;
    process.stdout.write(`\r📝 Inserted ${inserted}/${allMentions.length} mentions...`);
  }

  console.log(`\n✅ Seeded ${inserted} mentions across ${brands.length} brands`);
  console.log('\n🎉 Seed complete! You can now start the server.');

  brands.forEach((b) => console.log(`   Brand: ${b.name} (${b._id})`));

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error('❌ Seed error:', err);
  process.exit(1);
});
