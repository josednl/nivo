import type { Request, Response } from 'express';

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

export interface GraphQLRequest extends Request {
  user?: AuthUser | null;
}

export interface GraphQLContext {
  req: GraphQLRequest;
  res: Response;
  user: AuthUser | null;
  session: AuthSession | null;
}
