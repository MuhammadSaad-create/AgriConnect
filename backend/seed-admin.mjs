import pg from 'pg';
import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';

const { Client } = pg;

const client = new Client({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

async function createAdmin() {
  await client.connect();

  try {
    const email = 'admin@example.com';

    const existing = await client.query(
      'SELECT id FROM users WHERE email = $1',
      [email],
    );

    if (existing.rows.length > 0) {
      console.log('Account already exists. No changes made.');
      return;
    }

    const password = randomBytes(18).toString('base64url');

    const passwordHash = await bcrypt.hash(password, 12);

    await client.query(
      `INSERT INTO users
        (
          full_name,
          email,
          password_hash,
          role,
          status,
          verified_at
        )
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [
        'AgriConnect Admin',
        email,
        passwordHash,
        'ADMIN',
        'ACTIVE',
      ],
    );

    console.log('Admin created successfully');
    console.log('Email:', email);
    console.log('Generated password:', password);
    console.log('Save this password privately.');
  } finally {
    await client.end();
  }
}

createAdmin().catch((error) => {
  console.error('Admin creation failed:', error.message);
  process.exitCode = 1;
});