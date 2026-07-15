import { Module } from '@nestjs/common';
import { MockWeatherProvider } from './mock-weather.provider';
import { WeatherApiService } from './weather-api.service';
import { WeatherCacheService } from './weather-cache.service';

/** Encapsulates all WeatherAI access. Only WeatherApiService is exported. */
@Module({
  providers: [WeatherApiService, WeatherCacheService, MockWeatherProvider],
  exports: [WeatherApiService],
})
export class WeatherModule {}
