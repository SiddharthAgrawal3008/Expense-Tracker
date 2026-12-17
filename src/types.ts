export const CATEGORIES = [
  "Food",
  "Groceries and snacks",
  "Travel",
  "Rent and fees",
  "Recharge and subscriptions",
  "Study",
  "Fun",
  "Health",
  "Other",
] as const;

export type Category = (typeof CATEGORIES)[number];

export type PaymentMethod = "UPI" | "Cash";

export type Friend = {
  id: string;
  name: string;
  phone?: string;
  lastRemindedAt?: string;
};

export type ExpenseShare = {
  personId: string; // "me" or friend id
  paise: number;
};

export type Expense = {
  id: string;
  amountPaise: number;
  category: string;
  note: string;
  date: string; // YYYY-MM-DD, local date
  method: PaymentMethod;
  paidBy: string; // "me" or a friend id
  shares: ExpenseShare[];
};

export type Settlement = {
  id: string;
  friendId: string;
  direction: "friendPaidMe" | "iPaidFriend";
  amountPaise: number;
  date: string; // YYYY-MM-DD, local date
};

export type UserSettings = {
  myName: string;
  myUpiId: string;
};

export type AppData = {
  friends: Friend[];
  expenses: Expense[];
  settlements: Settlement[];
  settings: UserSettings;
};
