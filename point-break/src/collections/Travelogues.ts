import { CollectionConfig } from 'payload';
import { lexicalEditor } from '@payloadcms/richtext-lexical';

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

const Travelogues: CollectionConfig = {
  slug: 'travelogues',

  admin: { useAsTitle: 'title' },

  access: { read: () => true },

  hooks: {
    beforeChange: [
      ({ data }) => {
        if (data?.title && !data?.slug) {
          data.slug = slugify(data.title);
        }
        return data;
      },
    ],
  },

  fields: [
    { name: 'title', type: 'text', required: true },

    {
      name: 'slug',
      type: 'text',
      unique: true,
      required: false,
      admin: {
        description: 'Autogenereres fra tittel hvis tom',
      },
    },

    { name: 'date', type: 'date' },
    { name: 'ingress', type: 'textarea' },
    { name: 'coverImage', type: 'upload', relationTo: 'media' },

    {
      name: 'content',
      type: 'richText',
      required: true,
      editor: lexicalEditor(),
    },
  ],
};

export default Travelogues;