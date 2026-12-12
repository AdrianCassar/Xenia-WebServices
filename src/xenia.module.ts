import { Module, Global, ConsoleLogger, Scope } from '@nestjs/common';
import { ApplicationModule } from './application/application.module';
import { DomainModule } from './domain/domain.module';
import { PersistenceModule } from './infrastructure/persistence/persistence.module';
import { PresentationModule } from './infrastructure/presentation/presentation.module';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';

@Global()
@Module({
  imports: [
    ApplicationModule,
    DomainModule,
    PersistenceModule,
    PresentationModule,
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'src/public'),
      serveRoot: '/',
      // Matched before legacy paths are rewritten to /v1.
      exclude: ['/v1/{*splat}', '/title/{*splat}', '/xstorage/{*splat}'],
      serveStaticOptions: { extensions: ['html'] },
      // exclude:, ['/api/{*splat}'],
    }),
  ],
  controllers: [],
  providers: [
    {
      provide: ConsoleLogger,
      useClass: ConsoleLogger,
      // Due to transient scope, each controller will have its own unique instance of ConsoleLogger.
      scope: Scope.TRANSIENT,
    },
  ],
  exports: [ConsoleLogger],
})
export class XeniaModule {}
