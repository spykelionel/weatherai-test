import { forecastDate, timeAgo } from '@/lib/format';
import { Alert } from '@/lib/types';
import { conditionTone, TONE_BADGE, TONE_BORDER, TONE_TEXT } from '@/lib/tones';
import { ConnectionState } from '@/lib/useAlertStream';
import { BellIcon, ConditionIcon, DropletIcon, RuleIcon, ThermometerHotIcon, WindIcon } from './icons';

function ConnBadge({ connection }: { connection: ConnectionState }) {
  const color =
    connection === 'open' ? 'bg-ok' : connection === 'connecting' ? 'bg-warn animate-pulse' : 'bg-dim';
  const label =
    connection === 'open' ? 'Live' : connection === 'connecting' ? 'Connecting…' : 'Offline';
  return (
    <span className="inline-flex items-center gap-2 text-xs text-dim">
      <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
      {label}
    </span>
  );
}

export function AlertFeed({
  alerts,
  connection,
}: {
  alerts: Alert[];
  connection: ConnectionState;
}) {
  return (
    <div className="card">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <BellIcon size={18} className="text-warn" />
          Live alert feed
        </h2>
        <ConnBadge connection={connection} />
      </div>
      <p className="mb-4 mt-1 text-xs text-dim">
        Alerts stream in real time over Server-Sent Events as conditions match.
      </p>

      {alerts.length === 0 ? (
        <div className="px-2 py-7 text-center text-sm text-dim">
          No alerts yet. Create a subscription and hit &ldquo;Check now&rdquo; to trigger one.
        </div>
      ) : (
        <div className="flex max-h-[620px] flex-col gap-2.5 overflow-y-auto">
          {alerts.map((a) => {
            const tone = conditionTone(a.day.condition);
            return (
              <div
                key={a.id}
                className={`flex animate-slidein gap-3 rounded-xl border border-line border-l-4 bg-panel2 p-3.5 ${TONE_BORDER[tone]}`}
              >
                <div
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-line bg-white/5 ${TONE_TEXT[tone]}`}
                  title={`Condition: ${a.day.condition}`}
                >
                  <ConditionIcon condition={a.day.condition} size={26} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[0.68rem] font-bold capitalize tracking-wide ${TONE_BADGE[tone]}`}
                    >
                      <RuleIcon type={a.rule.type} size={13} />
                      {a.rule.type.replace('_', ' ').toLowerCase()}
                    </span>
                    <strong className="truncate text-sm">
                      {a.subscriptionLabel ?? a.location.name ?? 'Subscription'}
                    </strong>
                    <span className="ml-auto shrink-0 rounded-md bg-white/5 px-2 py-0.5 text-[0.7rem] font-medium text-dim">
                      {forecastDate(a.day.date)}
                    </span>
                  </div>
                  <div className="text-sm">{a.reason}</div>
                  <div className="mt-2 flex flex-wrap gap-3.5 text-xs text-dim">
                    <span
                      className="inline-flex cursor-help items-center gap-1.5"
                      title="Temperature — daytime high / overnight low (°C)"
                    >
                      <ThermometerHotIcon size={14} /> {a.day.tempMaxC}° / {a.day.tempMinC}°
                    </span>
                    <span
                      className="inline-flex cursor-help items-center gap-1.5"
                      title="Maximum wind speed (km/h)"
                    >
                      <WindIcon size={14} /> {a.day.windMaxKph} km/h
                    </span>
                    <span
                      className="inline-flex cursor-help items-center gap-1.5"
                      title="Expected precipitation (mm)"
                    >
                      <DropletIcon size={14} /> {a.day.precipMm}mm
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-2 text-[0.72rem] text-dim">
                    <span>
                      {a.location.name ?? `${a.location.lat.toFixed(2)}, ${a.location.lon.toFixed(2)}`}
                    </span>
                    <span>·</span>
                    <span>{timeAgo(a.firedAt)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
