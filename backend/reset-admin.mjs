import pg from 'pg';
import bcrypt from 'bcrypt';
import { execFileSync } from 'node:child_process';

function askPassword(message) {
  process.stdout.write(message);

  const password = execFileSync(
    '/bin/bash',
    [
      '-c',
      'IFS= read -rs password && printf "%s" "$password"',
    ],
    {
      encoding: 'utf8',
      stdio: ['inherit', 'pipe', 'inherit'],
    }
  );

  console.log();

  return password;
}

const email = 'admin@agriconnect.local';

const password = askPassword(
  'Enter new admin password: '
);

const confirmPassword = askPassword(
  'Confirm new password: '
);

if (password !== confirmPassword) {
  console.log('Passwords do not match.');
  process.exit(1);
}

if (
  password.trim().length < 8 ||
  Buffer.byteLength(password) > 72
) {
  console.log('Use at least 8 characters and a maximum of 72 bytes.');
  process.exit(1);
}

const client = new pg.Client({
  host: '127.0.0.1',
  port: 5432,
  user: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: 'agriconnect',
});

try {
  await client.connect();

  const hash = await bcrypt.hash(password, 12);

  const result = await client.query(
    `UPDATE public.users
     SET password_hash = $1,
         session_version = session_version + 1,
         updated_at = NOW()
     WHERE email = $2
       AND role = 'ADMIN'
       AND status = 'ACTIVE'
       AND deleted_at IS NULL
     RETURNING email`,
    [hash, email]
  );

  if (result.rowCount === 1) {
    console.log('Admin password reset successfully!');
    console.log('Email:', email);
  } else {
    console.log('Active administrator not found.');
  }
} catch (error) {
  console.error('Error:', error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}