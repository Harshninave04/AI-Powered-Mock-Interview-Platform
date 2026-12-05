/** @type { import("drizzle-kit").Config } */
export default {
  schema: './lib/schema.js',
  dialect: 'postgresql',
  dbCredentials: {
    // Never commit credentials. Set DATABASE_URL in .env.local (see .env.example).
    url: process.env.DATABASE_URL,
  },
};
