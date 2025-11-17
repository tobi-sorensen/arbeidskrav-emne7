import { CollectionConfig } from 'payload';

const Media: CollectionConfig = {
  slug: 'media',
  upload: ( {
    staticDir: 'public/uploads',
    staticURL: '/uploads',
  } as unknown ) as any,
  fields: [],
};

export default Media;