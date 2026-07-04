export {};

declare global {
  namespace Express {
    interface Request {
      auth?: {
        userProfileId: string;
        supabaseUserId: string;
        email: string;
        fullName: string;
        accessToken: string;
        roles: string[];
        primaryRole: string | null;
      };
    }
  }
}