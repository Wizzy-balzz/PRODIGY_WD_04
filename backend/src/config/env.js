import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from project root or backend folder
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT || 5000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME || 'milo_chat_db',
  },
  session: {
    secret: process.env.SESSION_SECRET || 'milo_dev_secret_change_me_in_production_64chars',
    maxAgeMs: Number(process.env.SESSION_MAX_AGE_MS || 7 * 24 * 60 * 60 * 1000),
    cookieSecure: process.env.COOKIE_SECURE === 'true',
  },
  upload: {
    maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB || 10),
    dir: path.resolve(__dirname, '../../', process.env.UPLOAD_DIR || 'uploads'),
  },
  rateLimit: {
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
    authMax: Number(process.env.AUTH_RATE_LIMIT_MAX || 30),
    apiMax: Number(process.env.API_RATE_LIMIT_MAX || 500),
  },
};
