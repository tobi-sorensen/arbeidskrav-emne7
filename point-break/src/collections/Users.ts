import { CollectionConfig } from 'payload';

const Users: CollectionConfig = {
  slug: 'users',
  auth: true,
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'email', type: 'email', required: true },
    ({ name: 'password', type: 'password', required: true } as unknown) as any,
    { name: 'role', type: 'select', options: ['admin', 'editor', 'user'], defaultValue: 'admin' }
  ]
};

export default Users;
