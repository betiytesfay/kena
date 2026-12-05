class Survivor {
  static async create(client, { name, location, phone }) {
    const query = `
      INSERT INTO survivors (name, location, phone)
      VALUES ($1, $2, $3)
      RETURNING id, name, location, phone, created_at;
    `;
    const values = [name.trim(), location.trim(), phone ? phone.trim() : null];
    const result = await client.query(query, values);
    return result.rows[0];
  }
}

module.exports = Survivor;