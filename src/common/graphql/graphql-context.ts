export interface AuthUser {
  id: string;
  email: string;
  name: string;
  image: string | null;
  emailVerified: boolean;
}

export interface AuthSession {
  id: string;
  token: string;
  expiresAt: Date;
  userId: string;
}

export interface GraphQLContext {
  req: any;
  res: any;
  user: AuthUser | null;
  session: AuthSession | null;
}
