import { useMemo } from 'react';
import { DAY_NAMES, type Parity } from '@/lib/types';
import { minutesToTime } from '@/lib/toFa';
import { sessionsForWeek } from '@/lib/conflict';
import { CourseBlock, type ScheduleEntry } from './CourseBlock';

const DAYS = [0, 1, 2, 3, 4, 5];

interface PositionedSession {
  start: number;
  end: number;
  lane: number;
  lanes: number;
  entry: ScheduleEntry;
}

function layoutDay(sessions: { start: number; end: number; entry: ScheduleEntry }[]): PositionedSession[] {
  const sorted = [...sessions].sort((a, b) => a.start - b.start || a.end - b.end);
  const laneEnds: number[] = [];
  const assigned: (PositionedSession & { cluster: number })[] = [];
  let cluster = 0;
  let clusterEnd = 0;

  for (const item of sorted) {
    if (item.start >= clusterEnd) {
      cluster += 1;
      clusterEnd = item.end;
    } else {
      clusterEnd = Math.max(clusterEnd, item.end);
    }
    let lane = laneEnds.findIndex((end, index) => end <= item.start && index < 3);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(item.end);
    } else {
      laneEnds[lane] = item.end;
    }
    assigned.push({ ...item, lane, lanes: 1, cluster });
  }

  const clusterCounts = new Map<number, number>();
  for (const item of assigned) {
    clusterCounts.set(item.cluster, Math.max(clusterCounts.get(item.cluster) ?? 1, item.lane + 1));
  }
  return assigned.map((item) => ({
    start: item.start,
    end: item.end,
    lane: item.lane,
    lanes: clusterCounts.get(item.cluster) ?? 1,
    entry: item.entry,
  }));
}

export function WeeklyGrid({
  entries,
  week,
  onEntryClick,
  compact,
}: {
  entries: ScheduleEntry[];
  week: 'odd' | 'even';
  onEntryClick?: (entry: ScheduleEntry) => void;
  compact?: boolean;
}) {
  const { dayStart, dayEnd, byDay } = useMemo(() => {
    const sessions: { day: number; start: number; end: number; entry: ScheduleEntry }[] = [];
    for (const entry of entries) {
      const filtered = sessionsForWeek(entry.sessions, week);
      for (const session of filtered) {
        sessions.push({ day: session.day, start: session.start, end: session.end, entry });
      }
    }
    const starts = sessions.map((s) => s.start);
    const ends = sessions.map((s) => s.end);
    const start = Math.min(8 * 60, ...(starts.length ? starts : [8 * 60]));
    const end = Math.max(18 * 60, ...(ends.length ? ends : [18 * 60]));
    const map = new Map<number, { start: number; end: number; entry: ScheduleEntry }[]>();
    for (const session of sessions) {
      const list = map.get(session.day) ?? [];
      list.push(session);
      map.set(session.day, list);
    }
    return {
      dayStart: Math.floor(start / 60) * 60,
      dayEnd: Math.ceil(end / 60) * 60,
      byDay: map,
    };
  }, [entries, week]);

  const totalMinutes = Math.max(60, dayEnd - dayStart);
  const hourMarks: number[] = [];
  for (let minute = dayStart; minute <= dayEnd; minute += 60) hourMarks.push(minute);

  return (
    <div className="week-grid">
      <div className="week-grid__head">
        {DAYS.map((day) => (
          <div key={day} className="week-grid__head-cell">
            {DAY_NAMES[day]}
          </div>
        ))}
        <div className="week-grid__head-cell week-grid__head-cell--time">ساعت</div>
      </div>

      <div className="week-grid__body" style={{ height: compact ? 420 : 540 }}>
        {DAYS.map((day) => {
          const positioned = layoutDay(byDay.get(day) ?? []);
          return (
            <div key={day} className="week-grid__col">
              {hourMarks.slice(1, -1).map((mark) => (
                <span
                  key={mark}
                  className="week-grid__line"
                  style={{ top: `${((mark - dayStart) / totalMinutes) * 100}%` }}
                  aria-hidden
                />
              ))}
              {positioned.map((item, index) => {
                const top = ((item.start - dayStart) / totalMinutes) * 100;
                const height = Math.max(6, ((item.end - item.start) / totalMinutes) * 100);
                const width = 100 / item.lanes;
                return (
                  <CourseBlock
                    key={`${item.entry.offering.id}-${day}-${index}`}
                    entry={item.entry}
                    compact={compact || height < 14}
                    onClick={onEntryClick ? () => onEntryClick(item.entry) : undefined}
                    style={{
                      position: 'absolute',
                      top: `${top}%`,
                      height: `calc(${height}% - 6px)`,
                      insetInlineStart: `${item.lane * width}%`,
                      width: `calc(${width}% - 6px)`,
                      marginInlineStart: 3,
                    }}
                  />
                );
              })}
            </div>
          );
        })}
        <div className="week-grid__times">
          {hourMarks.map((mark) => (
            <span
              key={mark}
              className="week-grid__time"
              style={{ top: `${((mark - dayStart) / totalMinutes) * 100}%` }}
            >
              {minutesToTime(mark)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** کارت‌های روز — نمای موبایل */
export function DayScheduleCards({
  entries,
  week,
  day,
  onEntryClick,
}: {
  entries: ScheduleEntry[];
  week: 'odd' | 'even';
  day: number;
  onEntryClick?: (entry: ScheduleEntry) => void;
}) {
  const items = entries
    .flatMap((entry) =>
      sessionsForWeek(entry.sessions, week)
        .filter((session) => session.day === day)
        .map((session) => ({ entry, session })),
    )
    .sort((a, b) => a.session.start - b.session.start);

  if (!items.length) {
    return (
      <div className="day-empty">
        <span className="t-sm muted">در این روز کلاسی ندارید.</span>
      </div>
    );
  }

  return (
    <div className="stack-sm">
      {items.map(({ entry, session }) => (
        <div key={`${entry.offering.id}-${session.start}`} className="day-class">
          <span className="day-class__time num">
            {minutesToTime(session.start)}
            <br />
            <span className="faint">{minutesToTime(session.end)}</span>
          </span>
          <span className="day-class__body">
            <CourseBlock entry={{ ...entry, sessions: [session] }} onClick={onEntryClick ? () => onEntryClick(entry) : undefined} />
          </span>
        </div>
      ))}
    </div>
  );
}

export function weekLabel(week: 'odd' | 'even'): string {
  return week === 'odd' ? 'هفته فرد' : 'هفته زوج';
}

export function parityMatches(parity: Parity, week: 'odd' | 'even'): boolean {
  return parity === 'all' || parity === week;
}
