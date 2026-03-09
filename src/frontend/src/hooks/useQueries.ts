import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  Summary,
  Transaction,
  TransactionInput,
} from "../types/transaction";
import { useActor } from "./useActor";

// ── Query Keys ─────────────────────────────────────────────────────────────
export const QUERY_KEYS = {
  transactions: ["transactions"] as const,
  transaction: (id: bigint) => ["transactions", id.toString()] as const,
  summary: ["summary"] as const,
};

// ── Helpers ─────────────────────────────────────────────────────────────────
// Candid optional [T] | [] -> T | null
function unwrapOptional<T>(val: [] | [T]): T | null {
  if (val.length > 0) {
    return val[0] as T;
  }
  return null;
}

// ── Queries ─────────────────────────────────────────────────────────────────
export function useTransactions() {
  const { actor, isFetching } = useActor();
  return useQuery<Transaction[]>({
    queryKey: QUERY_KEYS.transactions,
    queryFn: async () => {
      if (!actor) return [];
      const result = await (actor as any).getTransactions();
      return result as Transaction[];
    },
    enabled: !!actor && !isFetching,
    staleTime: 30_000,
  });
}

export function useTransaction(id: bigint | null) {
  const { actor, isFetching } = useActor();
  return useQuery<Transaction | null>({
    queryKey: QUERY_KEYS.transaction(id ?? BigInt(0)),
    queryFn: async () => {
      if (!actor || id === null) return null;
      const result = await (actor as any).getTransaction(id);
      return unwrapOptional(result as [] | [Transaction]);
    },
    enabled: !!actor && !isFetching && id !== null,
    staleTime: 30_000,
  });
}

export function useSummary() {
  const { actor, isFetching } = useActor();
  return useQuery<Summary | null>({
    queryKey: QUERY_KEYS.summary,
    queryFn: async () => {
      if (!actor) return null;
      const result = await (actor as any).getSummary();
      return result as Summary;
    },
    enabled: !!actor && !isFetching,
    staleTime: 30_000,
  });
}

// ── Mutations ───────────────────────────────────────────────────────────────
export function useAddTransaction() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation<Transaction, Error, TransactionInput>({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Actor not available");
      const result = await (actor as any).addTransaction(input);
      return result as Transaction;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transactions });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.summary });
    },
  });
}

export function useDeleteTransaction() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation<boolean, Error, bigint>({
    mutationFn: async (id) => {
      if (!actor) throw new Error("Actor not available");
      const result = await (actor as any).deleteTransaction(id);
      return result as boolean;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transactions });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.summary });
    },
  });
}

export function useUpdateTransaction() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation<
    Transaction | null,
    Error,
    { id: bigint; input: TransactionInput }
  >({
    mutationFn: async ({ id, input }) => {
      if (!actor) throw new Error("Actor not available");
      const result = await (actor as any).updateTransaction(id, input);
      return unwrapOptional(result as [] | [Transaction]);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transactions });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.summary });
    },
  });
}
