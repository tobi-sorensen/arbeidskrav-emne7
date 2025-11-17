import { buildConfig } from 'payload';
import path from 'path';
import { sqliteAdapter } from '@payloadcms/db-sqlite';

import Users from './collections/Users';
import Media from './collections/Media';
import Courses from './collections/Courses';
import Travelogues from './collections/Travelogues';
import Homepage from './collections/Homepage';

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  secret: process.env.PAYLOAD_SECRET || 'dev-secret',

  db: sqliteAdapter({
    client: {
      url: process.env.DATABASE_URL || 'file:./payload.sqlite',
    },
  }),

  admin: {
    user: 'users',
  },

  collections: [
    Users,
    Media,
    Courses,
    Travelogues,
    Homepage,
  ],
});