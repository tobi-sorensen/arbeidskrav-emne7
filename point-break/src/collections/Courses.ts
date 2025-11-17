import { CollectionConfig } from 'payload';

const Courses: CollectionConfig = {
  slug: 'courses',
  admin: { useAsTitle: 'title' },
  access: { read: () => true },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'price', type: 'number' },
    { name: 'spots', type: 'number' },
    { name: 'highlights', type: 'textarea' },
    { name: 'locationImage', type: 'upload', relationTo: 'media' }
  ]
};

export default Courses;