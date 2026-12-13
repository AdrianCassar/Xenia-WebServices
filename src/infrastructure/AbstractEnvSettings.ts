import { Injectable } from '@nestjs/common';

@Injectable()
export default abstract class AbstractEnvSettings<T> {
  protected getFullConfig() {
    return {
      presentation: {
        port: parseInt(process.env.API_PORT),
      },
      persistence: {
        mongoURI: process.env.MONGO_URI ? process.env.MONGO_URI : '',
        swagger_API: process.env.SWAGGER_API
          ? process.env.SWAGGER_API
          : 'false',
        SSL: process.env.SSL ? process.env.SSL : 'false',
        NGINX: process.env.NGINX || 'false',
        HEROKU_NGINX: process.env.HEROKU_NGINX || 'false',
        XSTORAGE: process.env.XSTORAGE || 'false',
        HEROKU_RELEASE_CREATED_AT: process.env.HEROKU_RELEASE_CREATED_AT,
        HEROKU_BUILD_COMMIT: process.env.HEROKU_BUILD_COMMIT,
        START_TIME: new Date().toISOString(),
      },
    };
  }

  public abstract get(): T;
}
