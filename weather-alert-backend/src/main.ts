import { Logger, ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import "reflect-metadata";
import { AppModule } from "./app.module";
import { AllExceptionsFilter } from "./common/http-exception.filter";
import { APP_CONFIG } from "./config/config.module";
import { AppConfig } from "./config/configuration";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { cors: false });
  // Read config from the container- by now @nestjs/config has loaded .env.
  const config = app.get<AppConfig>(APP_CONFIG);

  app.enableCors({
    origin:
      config.allowedOrigin === "*" ? true : config.allowedOrigin.split(","),
    methods: ["GET", "POST", "DELETE"],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());

  await app.listen(config.port);
  new Logger("Bootstrap").log(
    `Weather Alert backend listening on :${config.port} ` +
      `(mockWeather=${config.mockWeather}, pollMs=${config.pollMs})`,
  );
}

void bootstrap();
