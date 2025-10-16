import type { User } from '../collections/Users'

declare module 'payload' {
  export interface GeneratedTypes {
    users: User
  }
}
