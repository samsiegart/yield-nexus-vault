import React, { useState } from 'react';
import { ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { ComposedChart, Line, YAxis, CartesianGrid, Area } from 'recharts';
import { usePortfolioHistory } from '@/hooks/usePortfolioHistory';
import type { GetPortfoliosPortfolioIdHistoryFrequency } from '@/services/yds/mainnetYmax1/schemas';

// Map periods to API frequency values
const frequencyLabelMap: Record<
  string,
  GetPortfoliosPortfolioIdHistoryFrequency
> = {
  '4 H': '4h',
  '1 D': '1d',
  '1 W': '1w',
  '1 M': '1m',
  All: 'all',
};

const getFrequencyForPeriod = (
  period: string,
): GetPortfoliosPortfolioIdHistoryFrequency => {
  return frequencyLabelMap[period] || '1w';
};

const chartConfig = {
  value: {
    label: 'Portfolio Value',
    color: 'hsla(195, 66%, 49%, 1)',
  },
};

interface YieldChartProps {
  height?: string;
}

const YieldChart: React.FC<YieldChartProps> = ({
  height: _height = 'h-44',
}) => {
  const [selectedPeriod, setSelectedPeriod] = useState('1 W');

  const {
    data: historicalData,
    isLoading,
    isError,
  } = usePortfolioHistory({
    frequency: getFrequencyForPeriod(selectedPeriod),
  });

  // Calculate dynamic Y-axis domain based on actual data
  const values = historicalData.map(item => item.value);
  const minValue = values.length ? Math.min(...values) : 0;
  const maxValue = values.length ? Math.max(...values) : 0;
  const padding = values.length ? (maxValue - minValue) * 0.1 : 0;
  const yAxisMax = maxValue + padding || 1000; // Fallback for empty data

  return (
    <div className={`w-full h-52 relative`}>
      {/* Time range buttons */}
      <div className="absolute top-2 left-4 z-20 flex space-x-1">
        {Object.keys(frequencyLabelMap).map(period => (
          <button
            key={period}
            onClick={() => setSelectedPeriod(period)}
            className={`px-3 py-1 text-xs rounded-xl transition-colors text-table-text hover:text-white ${
              period === selectedPeriod ? 'text-white bg-button-secondary' : ''
            }`}
            disabled={isLoading}
          >
            {period}
          </button>
        ))}
      </div>

      {/* Loading indicator */}
      {isLoading && (
        <div className="absolute top-2 right-4 z-20">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
        </div>
      )}

      {/* Error indicator */}
      {isError && (
        <div className="absolute top-2 right-4 z-20 text-red-400 text-xs">
          Failed to load data
        </div>
      )}

      <ChartContainer
        config={chartConfig}
        className="w-full h-full relative z-10 [&_.recharts-cartesian-axis-tick_text]:fill-[hsla(0,0%,87%,1)] [&_.recharts-curve.recharts-tooltip-cursor]:stroke-[hsla(196,61%,30%,1)]"
      >
        <ComposedChart
          data={historicalData}
          margin={{ top: 60, right: 0, left: -10, bottom: 5 }}
        >
          <defs>
            <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsla(156, 58%, 60%, 0.15)" />
              <stop offset="100%" stopColor="transparent" />
            </linearGradient>
            <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#2AA6CE" />
              <stop offset="100%" stopColor="#5DD4A5" />
            </linearGradient>
            <pattern
              id="dotPattern"
              x="0"
              y="0"
              width="10"
              height="10"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="6" cy="6" r="1" fill="rgba(255, 255, 255, 0.1)" />
            </pattern>
          </defs>

          <CartesianGrid
            strokeDasharray="0"
            stroke="rgba(255, 255, 255, 0.1)"
            vertical={false}
          />

          <YAxis
            fontSize={12}
            tickLine={false}
            axisLine={false}
            tickFormatter={value => {
              if (yAxisMax >= 2000) {
                return `${(value / 1000).toFixed(0)}k`;
              } else if (yAxisMax >= 1000) {
                return `${(value / 1000).toFixed(1)}k`;
              } else {
                return `${value.toFixed(0)}`;
              }
            }}
            domain={[0, yAxisMax]}
            ticks={
              values.length ? [0, yAxisMax / 2, yAxisMax] : [3000, 6000, 9000]
            }
            tick={{
              fill: 'hsla(0, 0%, 87%, 1)',
              fontSize: 12,
              fontWeight: 300,
            }}
          />

          <ChartTooltip
            content={({ active, payload }) => {
              if (!active || !payload || !payload.length) {
                return null;
              }

              const value = payload[0].value;
              const formattedValue = new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD',
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
              }).format(Number(value));

              // Format the date to be user-friendly
              const dateString = payload[0].payload.date;
              const date = new Date(dateString);
              const formattedDate = date.toLocaleDateString('en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              });

              return (
                <div
                  className="flex flex-col items-start p-3 gap-2 w-[180px] h-20"
                  style={{
                    background: 'rgba(0, 0, 0, 0.24)',
                    border: '1px solid rgba(255, 255, 255, 0.05)',
                    backdropFilter: 'blur(12px)',
                    borderRadius: '12px',
                  }}
                >
                  {/* Time section */}
                  <div className="flex flex-row items-center gap-2 w-full h-5">
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ background: '#F4E4B9' }}
                    />
                    <span
                      className="text-white font-medium text-sm leading-5"
                      style={{ fontFamily: 'Inter' }}
                    >
                      {formattedDate}
                    </span>
                  </div>

                  {/* Divider */}
                  <div
                    className="w-full h-px"
                    style={{ border: '1px solid rgba(255, 255, 255, 0.1)' }}
                  />

                  {/* Info section */}
                  <div className="flex flex-col items-start w-full h-5">
                    <div className="flex flex-row justify-between items-center w-full h-5 gap-2">
                      <span
                        className="text-[#DEDEDE] font-medium text-xs leading-5"
                        style={{ fontFamily: 'Inter' }}
                      >
                        Value
                      </span>
                      <span
                        className="text-white font-bold text-xs leading-5"
                        style={{ fontFamily: 'Inter' }}
                      >
                        {formattedValue}
                      </span>
                    </div>
                  </div>
                </div>
              );
            }}
            cursor={{
              stroke: 'hsla(196, 61%, 30%, 1)',
              strokeWidth: 2,
            }}
          />

          {/* Area fill with gradient */}
          <Area
            type="monotone"
            dataKey="value"
            stroke="none"
            fill="url(#areaGradient)"
            fillOpacity={1}
          />

          {/* Dot pattern area */}
          <Area
            type="monotone"
            dataKey="value"
            stroke="none"
            fill="url(#dotPattern)"
            fillOpacity={0.9}
          />

          {/* Line on top */}
          <Line
            type="monotone"
            dataKey="value"
            stroke="url(#lineGradient)"
            strokeWidth={1}
            dot={false}
            activeDot={{
              r: 4,
              fill: '#F4E4B9',
            }}
          />
        </ComposedChart>
      </ChartContainer>
    </div>
  );
};

export default YieldChart;
