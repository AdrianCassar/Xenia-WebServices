import { NextFunction, Request, Response } from 'express';

const legacyApiPaths =
  /^\/(players|title|leaderboards|xstorage|sessions|whoami|DeleteSessions)(\/|\?|$)/i;

export const rewriteLegacyApiPaths = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  if (legacyApiPaths.test(req.url)) {
    req.url = '/v1' + req.url;
  }

  next();
};
