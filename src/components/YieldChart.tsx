import React from "react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Area,
  ReferenceLine,
} from "recharts";

// Fake data for the yield chart
const yieldData = [
  { date: "2024-01-15", value: 5000 },
  { date: "2024-01-30", value: 5200 },
  { date: "2024-02-14", value: 5400 },
  { date: "2024-02-28", value: 4800 },
  { date: "2024-03-15", value: 5100 },
  { date: "2024-03-30", value: 5500 },
  { date: "2024-04-15", value: 5700 },
  { date: "2024-04-30", value: 5800 },
  { date: "2024-05-15", value: 6000 },
  { date: "2024-05-30", value: 6200 },
  { date: "2024-06-15", value: 6400 },
  { date: "2024-06-30", value: 6500 },
  { date: "2024-07-15", value: 6700 },
  { date: "2024-07-30", value: 6800 },
  { date: "2024-08-15", value: 7000 },
  { date: "2024-08-30", value: 7200 },
  { date: "2024-09-15", value: 7400 },
  { date: "2024-09-30", value: 7500 },
  { date: "2024-10-15", value: 7700 },
  { date: "2024-10-30", value: 7800 },
  { date: "2024-11-15", value: 8000 },
  { date: "2024-11-30", value: 8100 },
  { date: "2024-12-15", value: 8200 },
];

const chartConfig = {
  value: {
    label: "Portfolio Value",
    color: "hsla(195, 66%, 49%, 1)",
  },
};

interface YieldChartProps {
  height?: string;
}

const YieldChart: React.FC<YieldChartProps> = ({ height = "h-44" }) => {
  return (
    <div className={`w-full h-52 relative`}>
      {/* Time range buttons */}
      <div className="absolute top-2 left-4 z-20 flex space-x-1">
        {["1 H", "4 H", "1 D", "1 W", "1 M", "All"].map((period) => (
          <button
            key={period}
            className={`px-3 py-1 text-xs rounded-xl transition-colors text-table-text  hover:text-white ${
              period === "1 H" && "text-white bg-button-secondary"
            }`}
          >
            {period}
          </button>
        ))}
      </div>

      <ChartContainer
        config={chartConfig}
        className="w-full h-full relative z-10 [&_.recharts-cartesian-axis-tick_text]:fill-[hsla(0,0%,87%,1)] [&_.recharts-curve.recharts-tooltip-cursor]:stroke-[hsla(196,61%,30%,1)]"
      >
        <ComposedChart
          data={yieldData}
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
            tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
            domain={[0, 8200]}
            ticks={[3000, 6000, 9000]}
            tick={{
              fill: "hsla(0, 0%, 87%, 1)",
              fontSize: 12,
              fontWeight: 300,
            }}
          />

          <ChartTooltip
            content={({ active, payload, label }) => {
              if (!active || !payload || !payload.length) {
                return null;
              }

              const value = payload[0].value;
              const formattedValue = new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: "USD",
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
              }).format(Number(value));

              // Format the date to be user-friendly
              const dateString = payload[0].payload.date;
              const date = new Date(dateString);
              const formattedDate = date.toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              });

              return (
                <div
                  className="flex flex-col items-start p-3 gap-2 w-[180px] h-20"
                  style={{
                    background: "rgba(0, 0, 0, 0.24)",
                    border: "1px solid rgba(255, 255, 255, 0.05)",
                    backdropFilter: "blur(12px)",
                    borderRadius: "12px",
                  }}
                >
                  {/* Time section */}
                  <div className="flex flex-row items-center gap-2 w-full h-5">
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ background: "#F4E4B9" }}
                    />
                    <span
                      className="text-white font-medium text-sm leading-5"
                      style={{ fontFamily: "Inter" }}
                    >
                      {formattedDate}
                    </span>
                  </div>

                  {/* Divider */}
                  <div
                    className="w-full h-px"
                    style={{ border: "1px solid rgba(255, 255, 255, 0.1)" }}
                  />

                  {/* Info section */}
                  <div className="flex flex-col items-start w-full h-5">
                    <div className="flex flex-row justify-between items-center w-full h-5 gap-2">
                      <span
                        className="text-[#DEDEDE] font-medium text-xs leading-5"
                        style={{ fontFamily: "Inter" }}
                      >
                        Value
                      </span>
                      <span
                        className="text-white font-bold text-xs leading-5"
                        style={{ fontFamily: "Inter" }}
                      >
                        {formattedValue}
                      </span>
                    </div>
                  </div>
                </div>
              );
            }}
            cursor={{
              stroke: "hsla(196, 61%, 30%, 1)",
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
              fill: "#F4E4B9",
            }}
          />
        </ComposedChart>
      </ChartContainer>
    </div>
  );
};

export default YieldChart;
