import { NextFunction, Request, Response } from "express";
import { verify } from "jsonwebtoken";
import authConfig from "./../utils/auth";

interface Payload {
  sub: string;
  isSubUser?: boolean;
  subUserId?: string;
  masterUserId?: string;
}

export function isAuthenticated(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const authToken = req.headers.authorization;

  if (!authToken) {
    return res.status(401).json({ message: "Token não enviado" });
  }

  const [, token] = authToken.split(" ");

  try {
    const decoded = verify(token, authConfig.jwt.secret) as Payload;

    req.isSubUser = Boolean(decoded.isSubUser);
    req.subUserId = decoded.subUserId;
    req.masterUserId = decoded.masterUserId;
    req.userId =
      decoded.isSubUser && decoded.masterUserId
        ? decoded.masterUserId
        : decoded.sub;

    return next();
  } catch (error) {
    return res.status(401).json({ message: "Internal server Error" });
  }
}
