import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { format, isWithinInterval, parseISO } from "date-fns";
import { ChevronRight, Moon, Receipt, Search, Sun, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTheme } from "next-themes";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useDeleteTransaction, useTransactions } from "../hooks/useQueries";
import { formatCurrency } from "../types/transaction";
import type { Transaction } from "../types/transaction";

const ALLOCATIONS = [
  {
    key: "tithe_amount" as keyof Transaction,
    label: "Tithe",
    percent: "10%",
    colorClass: "text-emerald-600 dark:text-emerald-400",
  },
  {
    key: "business_amount" as keyof Transaction,
    label: "Business",
    percent: "40%",
    colorClass: "text-blue-600 dark:text-blue-400",
  },
  {
    key: "personal_amount" as keyof Transaction,
    label: "Personal",
    percent: "20%",
    colorClass: "text-purple-600 dark:text-purple-400",
  },
  {
    key: "emergency_amount" as keyof Transaction,
    label: "Emergency",
    percent: "10%",
    colorClass: "text-orange-600 dark:text-orange-400",
  },
  {
    key: "savings_amount" as keyof Transaction,
    label: "Savings",
    percent: "20%",
    colorClass: "text-teal-600 dark:text-teal-400",
  },
];

function TransactionRow({
  tx,
  index,
  onSelect,
}: {
  tx: Transaction;
  index: number;
  onSelect: (tx: Transaction) => void;
}) {
  const ocid = `history.item.${index}`;
  return (
    <motion.button
      data-ocid={ocid}
      type="button"
      className="w-full flex items-center gap-3 p-3 rounded-xl bg-card hover:bg-muted/50 transition-colors text-left border border-border/40 shadow-xs"
      onClick={() => onSelect(tx)}
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2, delay: Math.min(index * 0.04, 0.3) }}
    >
      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
        <Receipt className="h-4.5 w-4.5 text-primary h-5 w-5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground truncate">
          {tx.client_name}
        </p>
        <p className="text-xs text-muted-foreground truncate">
          {tx.reason || "—"}
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">
          {tx.date ? format(parseISO(tx.date), "MMM d, yyyy") : "—"}
        </p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span className="text-sm font-bold text-foreground tabular-nums">
          {formatCurrency(tx.credit_amount)}
        </span>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </div>
    </motion.button>
  );
}

export function HistoryPage() {
  const { theme, setTheme } = useTheme();
  const { data: transactions, isLoading } = useTransactions();
  const deleteMutation = useDeleteTransaction();

  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);

  const filtered = useMemo(() => {
    if (!transactions) return [];
    return transactions
      .filter((tx) => {
        const matchesSearch =
          !search ||
          tx.client_name.toLowerCase().includes(search.toLowerCase());
        if (!matchesSearch) return false;

        if (dateFrom || dateTo) {
          try {
            const txDate = parseISO(tx.date);
            if (dateFrom && dateTo) {
              return isWithinInterval(txDate, {
                start: parseISO(dateFrom),
                end: parseISO(dateTo),
              });
            }
            if (dateFrom) return txDate >= parseISO(dateFrom);
            if (dateTo) return txDate <= parseISO(dateTo);
          } catch {
            return true;
          }
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, search, dateFrom, dateTo]);

  const handleDelete = async (id: bigint) => {
    try {
      await deleteMutation.mutateAsync(id);
      setSelectedTx(null);
      toast.success("Transaction deleted");
    } catch {
      toast.error("Failed to delete transaction");
    }
  };

  const isDark = theme === "dark";

  return (
    <div data-ocid="history.page" className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-card/90 backdrop-blur-md border-b border-border">
        <div className="flex items-center justify-between px-4 py-3 max-w-lg mx-auto">
          <h1 className="text-lg font-bold text-foreground">History</h1>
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

        {/* Search & filters */}
        <div className="px-4 pb-3 max-w-lg mx-auto space-y-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              data-ocid="history.search_input"
              placeholder="Search by client name…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <div className="flex-1 min-w-0">
              <Label className="text-xs text-muted-foreground mb-1 block">
                From
              </Label>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="h-8 text-xs"
              />
            </div>
            <div className="flex-1 min-w-0">
              <Label className="text-xs text-muted-foreground mb-1 block">
                To
              </Label>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="h-8 text-xs"
              />
            </div>
          </div>
        </div>
      </header>

      <div className="px-4 py-3 max-w-lg mx-auto">
        {/* Count badge */}
        {!isLoading && (
          <div className="flex items-center justify-between mb-3">
            <Badge variant="secondary" className="text-xs">
              {filtered.length} record{filtered.length !== 1 ? "s" : ""}
            </Badge>
          </div>
        )}

        {/* Loading skeletons */}
        {isLoading && (
          <div className="space-y-2">
            {["h1", "h2", "h3", "h4", "h5"].map((k) => (
              <Skeleton key={k} className="h-[72px] rounded-xl" />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && filtered.length === 0 && (
          <div
            data-ocid="history.empty_state"
            className="flex flex-col items-center justify-center py-16 text-center"
          >
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Receipt className="h-7 w-7 text-muted-foreground" />
            </div>
            <p className="font-semibold text-foreground mb-1">
              No transactions yet
            </p>
            <p className="text-sm text-muted-foreground">
              {search || dateFrom || dateTo
                ? "No results match your filters"
                : "Add your first income record to get started"}
            </p>
          </div>
        )}

        {/* Transaction list */}
        {!isLoading && filtered.length > 0 && (
          <div data-ocid="history.list" className="space-y-2">
            <AnimatePresence>
              {filtered.map((tx, i) => (
                <TransactionRow
                  key={tx.id.toString()}
                  tx={tx}
                  index={i + 1}
                  onSelect={setSelectedTx}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Detail Sheet */}
      <Sheet
        open={!!selectedTx}
        onOpenChange={(open) => {
          if (!open) setSelectedTx(null);
        }}
      >
        <SheetContent
          data-ocid="history.detail.sheet"
          side="bottom"
          className="max-h-[92dvh] rounded-t-2xl overflow-y-auto scrollbar-thin"
        >
          {selectedTx && (
            <>
              <SheetHeader className="mb-4">
                <SheetTitle className="text-left">
                  {selectedTx.client_name}
                </SheetTitle>
                <p className="text-sm text-muted-foreground text-left">
                  {selectedTx.date
                    ? format(parseISO(selectedTx.date), "MMMM d, yyyy")
                    : "—"}
                </p>
              </SheetHeader>

              {/* Slip image */}
              {selectedTx.slip_image && (
                <div className="mb-4">
                  <img
                    src={selectedTx.slip_image}
                    alt="Credit slip"
                    className="w-full max-h-48 object-contain rounded-xl border border-border bg-muted"
                  />
                </div>
              )}

              {/* Details */}
              <div className="space-y-3 mb-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    Credit Amount
                  </span>
                  <span className="text-xl font-bold text-foreground tabular-nums">
                    {formatCurrency(selectedTx.credit_amount)}
                  </span>
                </div>
                {selectedTx.reason && (
                  <div>
                    <span className="text-xs text-muted-foreground uppercase tracking-wide">
                      Description
                    </span>
                    <p className="text-sm text-foreground mt-0.5">
                      {selectedTx.reason}
                    </p>
                  </div>
                )}
              </div>

              <Separator className="mb-4" />

              {/* Allocation breakdown */}
              <div className="space-y-2 mb-6">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
                  Allocation Breakdown
                </p>
                {ALLOCATIONS.map(({ key, label, percent, colorClass }) => (
                  <div key={key} className="flex items-center justify-between">
                    <span className={`text-sm font-medium ${colorClass}`}>
                      {label}{" "}
                      <span className="text-muted-foreground font-normal">
                        ({percent})
                      </span>
                    </span>
                    <span className="text-sm font-semibold text-foreground tabular-nums">
                      {formatCurrency(selectedTx[key] as number)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Delete */}
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="destructive"
                    className="w-full gap-2"
                    data-ocid="history.detail.delete_button"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete Transaction
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Transaction?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently delete this income record. This
                      action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel data-ocid="history.detail.cancel_button">
                      Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                      data-ocid="history.detail.confirm_button"
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      onClick={() => handleDelete(selectedTx.id)}
                      disabled={deleteMutation.isPending}
                    >
                      {deleteMutation.isPending ? "Deleting…" : "Delete"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
