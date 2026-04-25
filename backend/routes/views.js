const express = require('express');
const router = express.Router();
const SavedView = require('../models/SavedView');

// POST /api/views
router.post('/', async (req, res, next) => {
  try {
    const { brandId, name, filters } = req.body;
    if (!brandId || !name) {
      return res.status(400).json({ error: 'brandId and name are required' });
    }
    const view = new SavedView({ brandId, name, filters: filters || {} });
    await view.save();
    res.status(201).json(view);
  } catch (err) {
    next(err);
  }
});

// GET /api/views/:brandId
router.get('/:brandId', async (req, res, next) => {
  try {
    const views = await SavedView.find({ brandId: req.params.brandId }).sort({ createdAt: -1 }).lean();
    res.json(views);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/views/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const view = await SavedView.findByIdAndDelete(req.params.id);
    if (!view) return res.status(404).json({ error: 'View not found' });
    res.json({ message: 'View deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
