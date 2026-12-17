import React from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Boxes,
  ArrowDownLeft,
  ArrowUpRight,
  TriangleAlert,
  CalendarDays,
} from "lucide-react";
import { fmt, Select } from "./controls";
import { series, status } from "./data";
const colors = ["#7054ed", "#10b99a", "#4285ed", "#f59b25"];
const labels = ["In stock", "Low stock", "Out of stock"];
const ring = ["#7054ed", "#ffb44c", "#fa7079"];
function Health({ rows, open }) {
  let start = 0;
  return (
    <section className="health">
      <h2>Stock health</h2>
      <div className="donut">
        <svg viewBox="0 0 120 120">
          <circle
            cx="60"
            cy="60"
            r="52"
            fill="none"
            stroke="#f6f6fb"
            strokeWidth="14"
          />
          {labels.map((l, i) => {
            const share =
              (rows.filter((r) => status(r) === l).length /
                (rows.length || 1)) *
              100;
            const offset = start;
            start += share;
            const gap = share === 100 ? 0 : Math.min(share * 0.15, 0.7);
            return (
              <circle
                key={l}
                cx="60"
                cy="60"
                r="52"
                transform="rotate(-90 60 60)"
                pathLength="100"
                strokeDasharray={Math.max(0, share - gap) + " 100"}
                strokeDashoffset={-offset}
                stroke={ring[i]}
                strokeWidth="14"
                fill="none"
              />
            );
          })}
        </svg>
        <div>
          <strong>{fmt(rows.length)}</strong>Stock records
        </div>
      </div>
      {labels.map((l, i) => {
        const count = rows.filter((r) => status(r) === l).length;
        return (
          <button key={l} className="legend" onClick={() => open(l)}>
            <i style={{ background: ring[i] }} />
            {l}
            <b>{count}</b>
            <span>{Math.round((100 * count) / (rows.length || 1))}%</span>
          </button>
        );
      })}
    </section>
  );
}
export default function Dashboard({ rows, moves, days, setDays, open }) {
  const history = series(rows, moves, days * 2);
  const points = history.slice(days);
  const total = (list, k) =>
    ["units", "low"].includes(k)
      ? list.at(-1)[k]
      : list.reduce((s, d) => s + d[k], 0);
  return (
    <>
      <div className="metrics">
        {["units", "IN", "OUT", "low"].map((k, i) => {
          const color = colors[[2, 0, 1, 3][i]];
          const Icon = [Boxes, ArrowDownLeft, ArrowUpRight, TriangleAlert][i];
          const value = total(points, k),
            prev = total(history.slice(0, days), k);
          const diff = prev
            ? Math.round(((value - prev) / prev) * 1000) / 10
            : null;
          return (
            <section key={k} style={{ "--color": color }}>
              <div className="row">
                <span className="tile">
                  <Icon size={19} />
                </span>
                {
                  ["Total stock", "Stock in", "Stock out", "Low stock alerts"][
                    i
                  ]
                }
              </div>
              <strong>{fmt(value)}</strong>
              <div className="spark">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={points}
                    margin={{ top: 4, right: 2, bottom: 1, left: 2 }}
                  >
                    <defs>
                      <linearGradient id={k} x1="0" x2="0" y1="0" y2="1">
                        <stop stopColor={color} stopOpacity={0.23} />
                        <stop offset="1" stopColor={color} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <YAxis hide domain={["dataMin", "dataMax"]} />
                    <Area
                      type="monotone"
                      dataKey={k}
                      stroke={color}
                      strokeWidth={2}
                      fill={"url(#" + k + ")"}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <small
                title={i === 3 ? "Includes out-of-stock records" : undefined}
              >
                <b
                  className={
                    diff === 0 || diff === null
                      ? "neutral"
                      : diff > 0 !== (i === 3)
                        ? "good"
                        : "bad"
                  }
                >
                  {diff === null
                    ? "—"
                    : (diff > 0 ? "↗ " : diff < 0 ? "↘ " : "") +
                      Math.abs(diff) +
                      "%"}
                </b>{" "}
                vs previous {days} days
              </small>
            </section>
          );
        })}
      </div>
      <div className="charts">
        <section className="trend">
          <div className="between">
            <h2>Stock movement</h2>
            <Select
              icon={CalendarDays}
              aria-label="Chart period"
              value={days}
              onChange={(e) => setDays(+e.target.value)}
            >
              {[7, 14, 30].map((n) => (
                <option key={n} value={n}>
                  Last {n} days
                </option>
              ))}
            </Select>
          </div>
          <div className="keys">
            <i style={{ background: colors[0] }} />
            Stock in
            <i style={{ background: colors[1] }} />
            Stock out
          </div>
          <div className="plot">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={points}
                margin={{ left: 0, right: 19, top: 10, bottom: 0 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="#e5e8ef"
                  strokeDasharray="4 4"
                />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  minTickGap={18}
                  tickMargin={11}
                  tick={{ fill: "#81889c", fontSize: 11 }}
                />
                <YAxis
                  width={37}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={9}
                  tickFormatter={(n) => (n >= 1000 ? n / 1000 + "k" : n)}
                  tick={{ fill: "#81889c", fontSize: 11 }}
                />
                <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                {["IN", "OUT"].map((k, i) => (
                  <Area
                    key={k}
                    type="monotone"
                    dataKey={k}
                    name={i ? "Stock out" : "Stock in"}
                    stroke={colors[i]}
                    strokeWidth={2.7}
                    fill={"url(#plot" + i + ")"}
                    isAnimationActive={false}
                  />
                ))}
                <defs>
                  {colors.slice(0, 2).map((c, i) => (
                    <linearGradient
                      key={i}
                      id={"plot" + i}
                      x1="0"
                      x2="0"
                      y1="0"
                      y2="1"
                    >
                      <stop stopColor={c} stopOpacity={0.19} />
                      <stop offset="1" stopColor={c} stopOpacity={0.005} />
                    </linearGradient>
                  ))}
                </defs>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
        <Health rows={rows} open={open} />
      </div>
    </>
  );
}
