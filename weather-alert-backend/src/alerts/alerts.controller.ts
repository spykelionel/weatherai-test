import { Controller, Get, MessageEvent, Query, Sse } from '@nestjs/common';
import { merge, map, Observable } from 'rxjs';
import { interval } from 'rxjs';
import { AlertStream } from '../notifications/alert-stream';
import { Alert } from './alert.entity';
import { AlertsService } from './alerts.service';

@Controller('alerts')
export class AlertsController {
  constructor(
    private readonly alerts: AlertsService,
    private readonly stream: AlertStream,
  ) {}

  /** Recent fired alerts from the in-memory ring buffer. */
  @Get()
  recent(@Query('limit') limit?: string): Alert[] {
    const n = Number.parseInt(limit ?? '', 10);
    return this.alerts.recent(Number.isFinite(n) ? n : 50);
  }

  /**
   * Server-Sent Events stream of alerts as they fire. A periodic heartbeat
   * comment keeps the connection alive through proxies and lets the client
   * detect drops and reconnect.
   */
  @Sse('stream')
  stream$(): Observable<MessageEvent> {
    const alerts$ = this.stream.asObservable().pipe(
      map((alert): MessageEvent => ({ type: 'alert', data: alert })),
    );
    const heartbeat$ = interval(25000).pipe(
      map((): MessageEvent => ({ type: 'heartbeat', data: { ts: new Date().toISOString() } })),
    );
    return merge(alerts$, heartbeat$);
  }
}
