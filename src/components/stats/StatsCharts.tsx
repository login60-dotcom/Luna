import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { StatsReport } from '@/src/types/luna';
import { formatDaysRu } from '@/src/engine/dateUtils';

interface StatsChartsProps {
  report: StatsReport;
}

interface TooltipPayloadItem {
  name?: string;
  value?: number;
  payload?: {
    startDate?: string;
    label?: string;
    isOutlier?: boolean;
    sharePercent?: number;
    emoji?: string;
  };
}

function CustomCycleTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  return (
    <div className="luna-card rounded-2xl px-3.5 py-2.5 text-xs space-y-0.5">
      <p className="font-semibold text-luna-text">{item.payload?.label}</p>
      <p className="text-luna-text-muted tabular-nums">
        {formatDaysRu(Number(item.value ?? 0))}
        {item.payload?.isOutlier ? ' (выброс)' : ''}
      </p>
    </div>
  );
}

function CustomCountTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  return (
    <div className="luna-card rounded-2xl px-3.5 py-2.5 text-xs space-y-0.5">
      <p className="font-semibold text-luna-text">
        {item.payload?.emoji ? `${item.payload.emoji} ` : ''}
        {item.payload?.label}
      </p>
      <p className="text-luna-text-muted tabular-nums">
        Отмечено дней: {item.value ?? 0} ({item.payload?.sharePercent ?? 0}%)
      </p>
    </div>
  );
}

function ChartEmptyState({ message }: { message: string }) {
  return (
    <div className="flex h-56 items-center justify-center rounded-2xl bg-luna-bg px-6 text-center text-sm text-luna-text-muted leading-relaxed">
      {message}
    </div>
  );
}

export function StatsCharts({ report }: StatsChartsProps) {
  const topSymptoms = report.symptomFrequency.slice(0, 8);
  const topMoods = report.moodFrequency.slice(0, 8).map((item) => ({
    ...item,
    shortAxis: `${item.emoji} ${item.label.split(' ')[0]}`,
  }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-6">
      {/* 1. Продолжительность циклов */}
      <section className="luna-card rounded-3xl p-5 sm:p-6 space-y-4 min-w-0">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-luna-text">
            Продолжительность циклов
          </h2>
          <p className="text-xs text-luna-text-muted">
            Изменение длины завершённых циклов (дней)
          </p>
        </div>

        {report.cycleLengthSeries.length < 1 ? (
          <ChartEmptyState message="Добавьте минимум 2 даты начала месячных, чтобы увидеть график длины циклов." />
        ) : (
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={report.cycleLengthSeries}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="lunaCycleFill" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor="var(--luna-accent)"
                      stopOpacity={0.28}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--luna-accent)"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="var(--luna-border)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'var(--luna-text-muted)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fill: 'var(--luna-text-muted)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CustomCycleTooltip />} />
                {report.averageCycleLength !== null && (
                  <ReferenceLine
                    y={report.averageCycleLength}
                    stroke="var(--luna-secondary)"
                    strokeDasharray="4 4"
                    label={{
                      value: `Среднее: ${report.averageCycleLength}`,
                      position: 'insideTopRight',
                      fill: 'var(--luna-secondary)',
                      fontSize: 11,
                    }}
                  />
                )}
                <Area
                  type="monotone"
                  dataKey="cycleLength"
                  stroke="var(--luna-accent)"
                  strokeWidth={2.5}
                  fill="url(#lunaCycleFill)"
                  activeDot={{ r: 5, fill: 'var(--luna-accent)' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* 2. Продолжительность месячных */}
      <section className="luna-card rounded-3xl p-5 sm:p-6 space-y-4 min-w-0">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-luna-text">
            Продолжительность месячных
          </h2>
          <p className="text-xs text-luna-text-muted">
            Количество дней кровотечения в каждом цикле
          </p>
        </div>

        {report.cycleLengthSeries.length < 1 ? (
          <ChartEmptyState message="Заполните даты начала и окончания месячных, чтобы увидеть их длительность по циклам." />
        ) : (
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={report.cycleLengthSeries}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid
                  stroke="var(--luna-border)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'var(--luna-text-muted)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: 'var(--luna-text-muted)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CustomCycleTooltip />} />
                <Bar
                  dataKey="periodLength"
                  fill="var(--luna-period)"
                  radius={[8, 8, 2, 2]}
                  maxBarSize={42}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* 3. Частота симптомов */}
      <section className="luna-card rounded-3xl p-5 sm:p-6 space-y-4 min-w-0">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-luna-text">
            Частота симптомов
          </h2>
          <p className="text-xs text-luna-text-muted">
            Наиболее частые отметки (включая ваши собственные симптомы)
          </p>
        </div>

        {topSymptoms.length === 0 ? (
          <ChartEmptyState message="За этот период ещё нет отмеченных симптомов. Добавляйте их в карточке дня или с главного экрана." />
        ) : (
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topSymptoms}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
              >
                <CartesianGrid
                  stroke="var(--luna-border)"
                  strokeDasharray="3 3"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: 'var(--luna-text-muted)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={126}
                  tick={{ fill: 'var(--luna-text)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CustomCountTooltip />} />
                <Bar
                  dataKey="count"
                  fill="var(--luna-fertile)"
                  radius={[0, 8, 8, 0]}
                  barSize={18}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* 4. Изменения настроения */}
      <section className="luna-card rounded-3xl p-5 sm:p-6 space-y-4 min-w-0">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-luna-text">
            Распределение настроения
          </h2>
          <p className="text-xs text-luna-text-muted">
            Какие эмоциональные состояния вы отмечали чаще всего
          </p>
        </div>

        {topMoods.length === 0 ? (
          <ChartEmptyState message="Отмечайте своё настроение в блоке «Как ты сегодня?», чтобы отслеживать его динамику." />
        ) : (
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topMoods}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
              >
                <CartesianGrid
                  stroke="var(--luna-border)"
                  strokeDasharray="3 3"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: 'var(--luna-text-muted)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="shortAxis"
                  width={126}
                  tick={{ fill: 'var(--luna-text)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CustomCountTooltip />} />
                <Bar
                  dataKey="count"
                  fill="var(--luna-accent)"
                  radius={[0, 8, 8, 0]}
                  barSize={18}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
