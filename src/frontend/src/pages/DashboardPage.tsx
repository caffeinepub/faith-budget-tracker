import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { format, startOfMonth, subMonths } from "date-fns";
import { DollarSign, Moon, Sun, TrendingUp } from "lucide-react";
import { motion } from "motion/react";
import { useTheme } from "next-themes";
import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useSummary, useTransactions } from "../hooks/useQueries";
import { formatCurrency } from "../types/transaction";

const CATEGORY_COLORS = {
  Tithe: "oklch(0.52 0.16 160)",
  Business: "oklch(0.45 0.14 215)",
  Personal: "oklch(0.52 0.16 270)",
  Emergency: "oklch(0.6 0.18 42)",
  Savings: "oklch(0.52 0.16 142)",
};

interface StatCardProps {
  label: string;
  value: string;
  subtitle: string;
  className: string;
  delay: number;
}

function StatCard({ label, value, subtitle, className, delay }: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.35, ease: "easeOut" }}
    >
      <div className={`rounded-2xl p-4 shadow-md ${className}`}>
        <p className="text-white/80 text-xs font-medium uppercase tracking-wider mb-1">
          {label}
        </p>
        <p className="text-white font-bold text-xl leading-tight truncate">
          {value}
        </p>
        <p className="text-white/70 text-xs mt-1">{subtitle}</p>
      </div>
    </motion.div>
  );
}

export function DashboardPage() {
  const { theme, setTheme } = useTheme();
  const { data: summary, isLoading: summaryLoading } = useSummary();
  const { data: transactions } = useTransactions();

  const donutData = useMemo(() => {
    if (!summary) return [];
    return [
      { name: "Tithe", value: summary.total_tithe },
      { name: "Business", value: summary.total_business },
      { name: "Personal", value: summary.total_personal },
      { name: "Emergency", value: summary.total_emergency },
      { name: "Savings", value: summary.total_savings },
    ].filter((d) => d.value > 0);
  }, [summary]);

  const monthlyData = useMemo(() => {
    if (!transactions) return [];
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = subMonths(new Date(), 5 - i);
      return {
        key: format(startOfMonth(d), "yyyy-MM"),
        label: format(d, "MMM"),
        total: 0,
      };
    });

    for (const tx of transactions) {
      const monthKey = tx.date.substring(0, 7);
      const bucket = months.find((m) => m.key === monthKey);
      if (bucket) bucket.total += tx.credit_amount;
    }
    return months;
  }, [transactions]);

  const isDark = theme === "dark";

  const stats = [
    {
      label: "Total Income",
      value: formatCurrency(summary?.total_income ?? 0),
      subtitle: `${Number(summary?.transaction_count ?? 0)} transactions`,
      className: "stat-income",
    },
    {
      label: "Tithe (10%)",
      value: formatCurrency(summary?.total_tithe ?? 0),
      subtitle: "Giving back",
      className: "stat-tithe",
    },
    {
      label: "Business (40%)",
      value: formatCurrency(summary?.total_business ?? 0),
      subtitle: "Operations",
      className: "stat-business",
    },
    {
      label: "Personal (20%)",
      value: formatCurrency(summary?.total_personal ?? 0),
      subtitle: "Daily needs",
      className: "stat-personal",
    },
    {
      label: "Emergency (10%)",
      value: formatCurrency(summary?.total_emergency ?? 0),
      subtitle: "Safety net",
      className: "stat-emergency",
    },
    {
      label: "Savings (20%)",
      value: formatCurrency(summary?.total_savings ?? 0),
      subtitle: "Future growth",
      className: "stat-savings",
    },
  ];

  return (
    <div data-ocid="dashboard.page" className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-card/90 backdrop-blur-md border-b border-border">
        <div className="flex items-center justify-between px-4 py-3 max-w-lg mx-auto">
          <div>
            <p className="text-xs text-muted-foreground font-medium">
              Welcome back
            </p>
            <h1 className="text-lg font-bold text-foreground leading-tight">
              Faith Budget Tracker
            </h1>
          </div>
          <Button
            variant="ghost"
            size="icon"
            data-ocid="dashboard.dark_mode.toggle"
            onClick={() => setTheme(isDark ? "light" : "dark")}
            className="rounded-full h-9 w-9"
            aria-label="Toggle dark mode"
          >
            {isDark ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </Button>
        </div>
      </header>

      <div className="px-4 py-4 max-w-lg mx-auto space-y-5">
        {/* Stat Cards */}
        {summaryLoading ? (
          <div className="grid grid-cols-2 gap-3">
            {["sk1", "sk2", "sk3", "sk4", "sk5", "sk6"].map((k) => (
              <Skeleton key={k} className="h-24 rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {stats.map((s, i) => (
              <StatCard key={s.label} {...s} delay={i * 0.07} />
            ))}
          </div>
        )}

        {/* Donut Chart */}
        {donutData.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45, duration: 0.35, ease: "easeOut" }}
          >
            <Card className="shadow-sm border-border/50">
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-3">
                  <DollarSign className="h-4 w-4 text-primary" />
                  <h2 className="font-semibold text-sm text-foreground">
                    Allocation Distribution
                  </h2>
                </div>
                <div className="flex items-center gap-4">
                  <ResponsiveContainer width="100%" height={160}>
                    <PieChart>
                      <Pie
                        data={donutData}
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={70}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {donutData.map((entry) => (
                          <Cell
                            key={entry.name}
                            fill={
                              CATEGORY_COLORS[
                                entry.name as keyof typeof CATEGORY_COLORS
                              ]
                            }
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number) => formatCurrency(value)}
                        contentStyle={{
                          backgroundColor: isDark
                            ? "oklch(0.2 0.03 215)"
                            : "white",
                          border: "1px solid oklch(0.9 0.015 200)",
                          borderRadius: "0.5rem",
                          fontSize: "12px",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex flex-col gap-1.5 text-xs shrink-0">
                    {donutData.map((entry) => (
                      <div key={entry.name} className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{
                            background:
                              CATEGORY_COLORS[
                                entry.name as keyof typeof CATEGORY_COLORS
                              ],
                          }}
                        />
                        <span className="text-muted-foreground">
                          {entry.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Bar Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55, duration: 0.35, ease: "easeOut" }}
        >
          <Card className="shadow-sm border-border/50">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="h-4 w-4 text-primary" />
                <h2 className="font-semibold text-sm text-foreground">
                  Monthly Income (6 months)
                </h2>
              </div>
              <ResponsiveContainer width="100%" height={160}>
                <BarChart
                  data={monthlyData}
                  margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={
                      isDark ? "oklch(1 0 0 / 0.08)" : "oklch(0 0 0 / 0.06)"
                    }
                  />
                  <XAxis
                    dataKey="label"
                    tick={{
                      fontSize: 11,
                      fill: isDark
                        ? "oklch(0.62 0.04 210)"
                        : "oklch(0.52 0.04 210)",
                    }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{
                      fontSize: 10,
                      fill: isDark
                        ? "oklch(0.62 0.04 210)"
                        : "oklch(0.52 0.04 210)",
                    }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) =>
                      `$${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`
                    }
                  />
                  <Tooltip
                    formatter={(value: number) => [
                      formatCurrency(value),
                      "Income",
                    ]}
                    contentStyle={{
                      backgroundColor: isDark ? "oklch(0.2 0.03 215)" : "white",
                      border: "1px solid oklch(0.9 0.015 200)",
                      borderRadius: "0.5rem",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="total"
                    fill="oklch(0.45 0.14 215)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        {/* Footer */}
        <footer className="text-center text-xs text-muted-foreground py-2">
          © {new Date().getFullYear()}. Built with love using{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-foreground transition-colors"
          >
            caffeine.ai
          </a>
        </footer>
      </div>
    </div>
  );
}
