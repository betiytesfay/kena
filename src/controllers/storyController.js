const pool = require('../config/db');
const Survivor = require('../models/Survivor');
const Story = require('../models/Story');

const submitStory = async (req, res) => {
  const { name, location, phone, stories_text } = req.body;
  const stories_audio = req.file ? `/uploads/voice-stories/${req.file.filename}` : null;

  // 1. Validate mandatory fields
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Name is required.' });
  }

  if (!location || !location.trim()) {
    return res.status(400).json({ error: 'Location is required.' });
  }

  const hasText = stories_text && stories_text.trim().length > 0;
  const hasAudio = Boolean(stories_audio);

  if (!hasText && !hasAudio) {
    return res.status(400).json({
      error: 'Please share your story either in writing (stories_text) or by voice recording (stories_audio).',
    });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const survivor = await Survivor.create(client, {
      name,
      location,
      phone,
    });

    const story = await Story.create(client, {
      survivor_id: survivor.id,
      stories_text: hasText ? stories_text : null,
      stories_audio,
    });

    await client.query('COMMIT');

    return res.status(201).json({
      message: 'Your story has been safely submitted.',
      data: {
        survivor,
        story,
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error submitting story:', error);
    return res.status(500).json({ error: 'Failed to submit report. Please try again.' });
  } finally {
    client.release();
  }
};

module.exports = { submitStory };