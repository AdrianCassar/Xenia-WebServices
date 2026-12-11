import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { XeniaModule } from 'src/xenia.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import PresentationSettings from 'src/infrastructure/presentation/settings/PresentationSettings';
import PersistenceSettings from 'src/infrastructure/persistence/settings/PersistenceSettings';
import compression from 'compression';
import helmet from 'helmet';
import { Request, Response, NextFunction } from 'express';
import { ConsoleLogger, VersioningType } from '@nestjs/common';
import fs from 'fs';
import { join } from 'path';

async function bootstrap() {
  const logger = new ConsoleLogger('Main');

  const envs = new PersistenceSettings().get();

  if (envs.mongoURI == '') {
    logger.error(`MONGO_URI is undefined!`);
  }

  const app = await NestFactory.create<NestExpressApplication>(XeniaModule, {
    rawBody: true,
  });

  const SSL_enabled = envs.SSL == 'true';
  const Swagger_enabled = envs.swagger_API == 'true';
  const Heroku_Nginx_enabled = envs.heroku_nginx == 'true';
  const Nginx_enabled = envs.nginx == 'true';
  const XStorage_enabled = envs.xstorage == 'true';

  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

  const legacyApiPaths =
    /^\/(players|title|leaderboards|xstorage|sessions|whoami|DeleteSessions)(\/|\?|$)/i;

  app.use((req: Request, _res: Response, next: NextFunction) => {
    if (legacyApiPaths.test(req.url)) {
      req.url = '/v1' + req.url;
    }

    next();
  });

  if (Swagger_enabled) {
    const config = new DocumentBuilder()
      .setTitle('Xenia Web API')
      .setDescription('')
      .setVersion('1.0.0')
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api', app, document);
  }

  app.enableCors();

  const frontendHelmet = helmet({
    contentSecurityPolicy: {
      directives: {
        'img-src': ["'self'", 'data:', 'https://xenia-manager.github.io'],
        upgradeInsecureRequests: SSL_enabled ? [] : null,
      },
    },
  });

  // Only apply helmet to the static frontend, not the API.
  // Pages are read from the public folder so new ones match with or without .html.
  const pages = fs
    .readdirSync(join(__dirname, '..', 'src/public'))
    .filter((file) => file.endsWith('.html'))
    .map((file) =>
      file.slice(0, -'.html'.length).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
    )
    .join('|');

  const frontendPaths = new RegExp(
    `^/((${pages})(\\.html)?|assets/.*|css/.*|js/.*|data/.*)?$`,
  );

  app.use((req: Request, res: Response, next: NextFunction) => {
    if (frontendPaths.test(req.path)) {
      return frontendHelmet(req, res, next);
    }

    next();
  });
  app.use(compression());

  // Increase limit so we can receive compressed XLast.
  // Newer clients only send the Matchmaking section, older clients send the full source.
  app.useBodyParser('json', { limit: '1mb' });

  // Support Heroku
  const PORT = process.env.PORT || new PresentationSettings().get().port;

  if (Heroku_Nginx_enabled || Nginx_enabled) {
    // Trust the first proxy (express)
    app.set('trust proxy', true);
  }

  // Heroku + Nginx
  if (Heroku_Nginx_enabled) {
    // Listen to ngnix socket
    await app.listen('/tmp/nginx.socket');

    // Let Ngnix know we want to start serving from the proxy
    fs.openSync('/tmp/app-initialized', 'w');
  } else {
    // Listen on all network interfaces
    await app.listen(PORT, '0.0.0.0');
  }

  logger.debug(``);
  logger.debug(`Swagger API:\t ${Swagger_enabled ? 'Enabled' : 'Disabled'}`);
  logger.debug(`SSL:\t\t ${SSL_enabled ? 'Enabled' : 'Disabled'}`);
  logger.debug(`Nginx:\t\t ${Nginx_enabled ? 'Enabled' : 'Disabled'}`);
  logger.debug(
    `Heroku & Nginx:\t ${Heroku_Nginx_enabled ? 'Enabled' : 'Disabled'}`,
  );
  logger.debug(`XStorage:\t\t ${XStorage_enabled ? 'Enabled' : 'Disabled'}`);
  logger.debug(``);
  logger.debug(`Application is running on: ${await app.getUrl()}`);
}
void bootstrap();
