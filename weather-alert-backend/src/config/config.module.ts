import { Global, Module } from "@nestjs/common";
import { AppConfig, loadConfiguration } from "./configuration";

/** Injection token for the validated, typed application config. */
export const APP_CONFIG = "APP_CONFIG";

/**
 * Global config module- provides a single frozen AppConfig object that any
 * service can inject with @Inject(APP_CONFIG). Loaded once at startup.
 */
@Global()
@Module({
  providers: [
    {
      provide: APP_CONFIG,
      useFactory: (): AppConfig => Object.freeze(loadConfiguration()),
    },
  ],
  exports: [APP_CONFIG],
})
export class ConfigModule {}
