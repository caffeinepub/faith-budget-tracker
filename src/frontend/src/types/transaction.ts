export interface Transaction {
  id: bigint;
  date: string;
  client_name: string;
  reason: string;
  credit_amount: number;
  tithe_amount: number;
  business_amount: number;
  personal_amount: number;
  emergency_amount: number;
  savings_amount: number;
  slip_image: string;
}

export interface TransactionInput {
  date: string;
  client_name: string;
  reason: string;
  credit_amount: number;
  slip_image: string;
}

export interface Summary {
  total_income: number;
  total_tithe: number;
  total_business: number;
  total_personal: number;
  total_emergency: number;
  total_savings: number;
  transaction_count: bigint;
}

export const ALLOCATION_RULES = {
  tithe: {
    percent: 10,
    label: "Tithe",
    key: "tithe_amount" as keyof Transaction,
  },
  business: {
    percent: 40,
    label: "Business",
    key: "business_amount" as keyof Transaction,
  },
  personal: {
    percent: 20,
    label: "Personal",
    key: "personal_amount" as keyof Transaction,
  },
  emergency: {
    percent: 10,
    label: "Emergency",
    key: "emergency_amount" as keyof Transaction,
  },
  savings: {
    percent: 20,
    label: "Savings",
    key: "savings_amount" as keyof Transaction,
  },
} as const;

export function calcAllocations(amount: number) {
  return {
    tithe: amount * 0.1,
    business: amount * 0.4,
    personal: amount * 0.2,
    emergency: amount * 0.1,
    savings: amount * 0.2,
  };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}
