/** A row of the `users` table, as the database stores it. */
export interface UserRecord {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  created_at: Date;
  updated_at: Date;
}

/** What the API is allowed to reveal about a user. Never includes the hash. */
export interface PublicUser {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: Number(user.id),
    name: user.name,
    email: user.email,
    createdAt: user.created_at.toISOString(),
  };
}
