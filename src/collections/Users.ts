import type { CollectionConfig } from 'payload'




export const Users: CollectionConfig = {
  slug: 'users',
  auth: true,

  admin: {
    useAsTitle: 'email',

    
    hidden: ({ user }) => user?.role !== 'admin',
  },

  
  
  
  access: {
    read: ({ req }) => {
      const user = req.user
      if (user?.role === 'admin') return true
      return { id: { equals: user?.id } } 
    },

    update: ({ req }) => {
      const user = req.user
      if (user?.role === 'admin') return true
      return { id: { equals: user?.id } } 
    },

    delete: ({ req }) => req.user?.role === 'admin',
    create: ({ req }) => req.user?.role === 'admin',
  },

  
  
  
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'staff',
      options: [
        { label: 'Admin', value: 'admin' },
        { label: 'Staff', value: 'staff' },
      ],
      admin: {
        position: 'sidebar',

        
        
        condition: ({ user }) => user?.role === 'admin',
      },
      access: {
        
        update: ({ req }) => req.user?.role === 'admin',
      },
    },
  ],
}
