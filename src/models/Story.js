class Story {
  static async create(client, { survivor_id, stories_text, stories_audio }) {
    const query = `
      INSERT INTO stories (survivor_id, stories_text, stories_audio)
      VALUES ($1, $2, $3)
      RETURNING id, survivor_id, stories_text, stories_audio, created_at;
    `;
    const values = [
      survivor_id,
      stories_text ? stories_text.trim() : null,
      stories_audio || null,
    ];
    const result = await client.query(query, values);
    return result.rows[0];
  }
}

module.exports = Story;