export {};

declare global {
  namespace Express {
    interface Request {
      auth?: {
        supabaseUserId: string;
        email: string;
        accessToken: string;
        roles: string[];
        primaryRole: string | null;
      };
    }
  }
}