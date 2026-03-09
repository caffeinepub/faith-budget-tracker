import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { format, parseISO, startOfMonth, subMonths } from "date-fns";
import { Download, Moon, PiggyBank, Sun, TrendingUp } from "lucide-react";
import { motion } from "motion/react";
import { useTheme } from "next-themes";
import { useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { useSummary, useTransactions } from "../hooks/useQueries";
import { formatCurrency } from "../types/transaction";

interface MonthlyData {
  month: string;
  label: string;
  count: number;
  income: number;
  tithe: number;
  business: number;
  personal: number;
  emergency: number;
  savings: number;
}

const AREA_COLORS = {
  tithe: "oklch(0.52 0.16 160)",
  business: "oklch(0.45 0.14 215)",
  personal: "oklch(0.52 0.16 270)",
  emergency: "oklch(0.6 0.18 42)",
  savings: "oklch(0.52 0.16 142)",
};

export function ReportsPage() {
  const { theme, setTheme } = useTheme();
  const { data: transactions, isLoading } = useTransactions();
  const { data: summary } = useSummary();

  const monthlyData = useMemo<MonthlyData[]>(() => {
    const months: MonthlyData[] = Array.from({ length: 6 }, (_, i) => {
      const d = subMonths(new Date(), 5 - i);
      return {
        month: format(startOfMonth(d), "yyyy-MM"),
        label: format(d, "MMM yyyy"),
        count: 0,
        income: 0,
        tithe: 0,
        business: 0,
        personal: 0,
        emergency: 0,
        savings: 0,
      };
    });

    if (transactions) {
      for (const tx of transactions) {
        const key = tx.date.substring(0, 7);
        const bucket = months.find((m) => m.month === key);
        if (bucket) {
          bucket.count++;
          bucket.income += tx.credit_amount;
          bucket.tithe += tx.tithe_amount;
          bucket.business += tx.business_amount;
          bucket.personal += tx.personal_amount;
          bucket.emergency += tx.emergency_amount;
          bucket.savings += tx.savings_amount;
        }
      }
    }
    return months;
  }, [transactions]);

  const handleExportCSV = () => {
    if (!transactions || transactions.length === 0) {
      toast.error("No transactions to export");
      return;
    }

    const headers = [
      "ID",
      "Date",
      "Client Name",
      "Reason",
      "Credit Amount",
      "Tithe (10%)",
      "Business (40%)",
      "Personal (20%)",
      "Emergency (10%)",
      "Savings (20%)",
    ];

    const rows = transactions.map((tx) => [
      tx.id.toString(),
      tx.date,
      `"${tx.client_name.replace(/"/g, '""')}"`,
      `"${(tx.reason || "").replace(/"/g, '""')}"`,
      tx.credit_amount.toFixed(2),
      tx.tithe_amount.toFixed(2),
      tx.business_amount.toFixed(2),
      tx.personal_amount.toFixed(2),
      tx.emergency_amount.toFixed(2),
      tx.savings_amount.toFixed(2),
    ]);

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `faith-budget-transactions-${format(new Date(), "yyyy-MM-dd")}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success("CSV exported successfully!");
  };

  const isDark = theme === "dark";

  return (
    <div data-ocid="reports.page" className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-card/90 backdrop-blur-md border-b border-border">
        <div className="flex items-center justify-between px-4 py-3 max-w-lg mx-auto">
          <h1 className="text-lg font-bold text-foreground">Reports</h1>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              data-ocid="reports.export.button"
              onClick={handleExportCSV}
              className="gap-2 h-8 text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
            <Button
              variant="ghost"
              size="icon"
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
        </div>
      </header>

      <div className="px-4 py-4 max-w-lg mx-auto space-y-5">
        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-3">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
          >
            <Card className="shadow-sm border-border/50">
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                    <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <span className="text-xs font-medium text-muted-foreground">
                    Total Tithe
                  </span>
                </div>
                {isLoading ? (
                  <Skeleton className="h-7 w-24" />
                ) : (
                  <p className="text-xl font-bold text-foreground tabular-nums">
                    {formatCurrency(summary?.total_tithe ?? 0)}
                  </p>
                )}
                <p className="text-xs text-muted-foreground mt-1">
                  10% of income
                </p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="shadow-sm border-border/50">
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center">
                    <PiggyBank className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  </div>
                  <span className="text-xs font-medium text-muted-foreground">
                    Total Savings
                  </span>
                </div>
                {isLoading ? (
                  <Skeleton className="h-7 w-24" />
                ) : (
                  <p className="text-xl font-bold text-foreground tabular-nums">
                    {formatCurrency(summary?.total_savings ?? 0)}
                  </p>
                )}
                <p className="text-xs text-muted-foreground mt-1">
                  20% of income
                </p>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Area Chart */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18 }}
        >
          <Card className="shadow-sm border-border/50">
            <CardContent className="pt-4">
              <p className="font-semibold text-sm text-foreground mb-4">
                Category Allocations Over Time
              </p>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart
                  data={monthlyData}
                  margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
                >
                  <defs>
                    {Object.entries(AREA_COLORS).map(([key, color]) => (
                      <linearGradient
                        key={key}
                        id={`grad-${key}`}
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                        <stop
                          offset="95%"
                          stopColor={color}
                          stopOpacity={0.0}
                        />
                      </linearGradient>
                    ))}
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={
                      isDark ? "oklch(1 0 0 / 0.08)" : "oklch(0 0 0 / 0.06)"
                    }
                  />
                  <XAxis
                    dataKey="label"
                    tick={{
                      fontSize: 10,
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
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{
                      backgroundColor: isDark ? "oklch(0.2 0.03 215)" : "white",
                      border: "1px solid oklch(0.9 0.015 200)",
                      borderRadius: "0.5rem",
                      fontSize: "11px",
                    }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }}
                    formatter={(value) =>
                      value.charAt(0).toUpperCase() + value.slice(1)
                    }
                  />
                  {(
                    [
                      "tithe",
                      "business",
                      "personal",
                      "emergency",
                      "savings",
                    ] as const
                  ).map((key) => (
                    <Area
                      key={key}
                      type="monotone"
                      dataKey={key}
                      stroke={AREA_COLORS[key]}
                      fill={`url(#grad-${key})`}
                      strokeWidth={2}
                      dot={false}
                    />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        {/* Monthly Summary Table */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <Card className="shadow-sm border-border/50">
            <CardContent className="pt-4">
              <p className="font-semibold text-sm text-foreground mb-3">
                Monthly Summary
              </p>
              {isLoading ? (
                <div className="space-y-2">
                  {["r1", "r2", "r3", "r4"].map((k) => (
                    <Skeleton key={k} className="h-10 w-full" />
                  ))}
                </div>
              ) : (
                <div className="overflow-x-auto -mx-2">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="text-xs font-semibold whitespace-nowrap">
                          Month
                        </TableHead>
                        <TableHead className="text-xs font-semibold text-center whitespace-nowrap">
                          Txns
                        </TableHead>
                        <TableHead className="text-xs font-semibold text-right whitespace-nowrap">
                          Total Income
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {monthlyData.map((row) => (
                        <TableRow key={row.month} className="hover:bg-muted/30">
                          <TableCell className="text-sm font-medium py-2">
                            {row.label}
                          </TableCell>
                          <TableCell className="text-sm text-center py-2">
                            {row.count}
                          </TableCell>
                          <TableCell className="text-sm font-semibold text-right py-2 tabular-nums">
                            {row.income > 0 ? formatCurrency(row.income) : "—"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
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
