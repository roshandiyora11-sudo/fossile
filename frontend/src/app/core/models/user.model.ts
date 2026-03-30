/**
 * User model interface
 */
export interface User {
  _id?: string;
  email: string;
  name?: string;
  isAdmin?: boolean;
  isBlocked?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

