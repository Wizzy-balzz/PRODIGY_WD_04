import session from 'express-session';
import MySQLStoreFactory from 'express-mysql-session';
import { pool } from './db.js';
import { env } from './env.js';

const MySQLStore = MySQLStoreFactory(session);

export const sessionStore = new MySQLStore(
  {
    clearExpired: true,
    checkExpirationInterval: 15 * 60 * 1000,
    expiration: env.session.maxAgeMs,
    createDatabaseTable: false,
    schema: {
      tableName: 'sessions',
      columnNames: {
        session_id: 'session_id',
        expires: 'expires',
        data: 'data',
      },
    },
  },
  pool
);

export const sessionMiddleware = session({
  name: 'milo.sid',
  secret: env.session.secret,
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    secure: env.session.cookieSecure,
    sameSite: 'lax',
    maxAge: env.session.maxAgeMs,
    path: '/',
  },
});
