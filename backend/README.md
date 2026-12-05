# Kena Backend — Confidential GBV Reporting & Support Platform (Ethiopia)

## Database Setup (PostgreSQL)

Ensure your PostgreSQL database is created with `UTF8` encoding to support Amharic (Ge'ez script) and English:

```sql
CREATE DATABASE kena_gbv WITH ENCODING 'UTF8';
```

### 1. Apply the Schema

```bash
psql "$DATABASE_URL" -f db/schema.sql
```

### 2. Seed Sample Data

Pass your encryption key from the environment (never hardcode or store it in the database):

```bash
PGOPTIONS="-c app.encryption_key=$ENCRYPTION_KEY" psql "$DATABASE_URL" -f db/seed.sql
```

### 3. Application Encryption Usage

In your backend application, read `process.env.ENCRYPTION_KEY` and pass it as a bound parameter (`$1`, `$2`, ...) to `pgp_sym_encrypt` and `pgp_sym_decrypt`.

### 4. Right to Erasure ("Delete My Data")

Call the database function to permanently remove a survivor and all their stories:

```sql
SELECT delete_survivor_data('<survivor-uuid>');
```
