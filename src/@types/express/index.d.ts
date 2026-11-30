declare namespace Express {
  export interface Request {
    userId: string;
    isSubUser?: boolean;
    subUserId?: string;
    masterUserId?: string;
  }
}
