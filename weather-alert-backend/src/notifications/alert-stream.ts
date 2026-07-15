import { Injectable } from "@nestjs/common";
import { Observable, Subject } from "rxjs";
import { Alert } from "../alerts/alert.entity";

/**
 * A hot stream of fired alerts. The SSE notifier publishes to it and the
 * /alerts/stream endpoint subscribes, giving the frontend real-time updates
 * without polling- and without a message broker.
 */
@Injectable()
export class AlertStream {
  private readonly subject = new Subject<Alert>();

  publish(alert: Alert): void {
    this.subject.next(alert);
  }

  asObservable(): Observable<Alert> {
    return this.subject.asObservable();
  }
}
