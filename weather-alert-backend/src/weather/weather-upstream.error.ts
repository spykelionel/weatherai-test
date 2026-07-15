/** Raised when the WeatherAI upstream cannot be reached or returns an error. */
export class WeatherUpstreamError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'WeatherUpstreamError';
  }
}
