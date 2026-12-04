export type Group = 'science' | 'commerce' | 'arts';
export type Wallet = 'bkash' | 'nagad' | 'rocket' | 'cash' | 'other';

export interface Settings {
  event_at: string;
  date_text: string;
  time_text: string;
  venue_short: string;
  venue_full: string;
  batch_total: number | null;
  fund_goal: number;
  fund_offline: number;
  organizers: string;
  contact_phone: string;
  bkash: string;
  nagad: string;
  rocket: string;
  bkash_collectors: Collector[];
}

export interface Collector {
  name: string;
  number: string;
}

export interface PublicMember {
  id: string;
  name: string;
  nick: string | null;
  grp: Group | null; // null when not given
  phone: string | null; // null when not given or the member chose to hide it
  city: string | null;
  work: string | null;
  coming: boolean;
}

export interface PublicPhoto {
  id: string;
  url: string;
  caption: string | null;
}

export interface FundSummary {
  raised: number;
  contributors: number;
}

export const GROUP_LABEL: Record<Group, string> = {
  science: 'বিজ্ঞান',
  commerce: 'ব্যবসায় শিক্ষা',
  arts: 'মানবিক',
};

export const WALLET_LABEL: Record<Wallet, string> = {
  bkash: 'বিকাশ',
  nagad: 'নগদ',
  rocket: 'রকেট',
  cash: 'ক্যাশ (হাতে হাতে)',
  other: 'অন্যান্য',
};

export const DEFAULT_SETTINGS: Settings = {
  event_at: '2026-12-18T10:00:00+06:00',
  date_text: '১৮ ডিসেম্বর ২০২৬, শুক্রবার',
  time_text: '[সময়]',
  venue_short: '[ভেন্যুর নাম]',
  venue_full: '[ভেন্যুর নাম, এলাকা]',
  batch_total: null,
  fund_goal: 200000,
  fund_offline: 0,
  organizers: '[আয়োজকদের নাম]',
  contact_phone: '[ফোন নাম্বার]',
  bkash: '',
  nagad: '',
  rocket: '',
  bkash_collectors: [],
};

/** Payment methods offered in the চাঁদা form (collection is bKash-only, plus hand cash). */
export const FORM_WALLETS: Wallet[] = ['bkash', 'cash'];

/** চাঁদা rates (৳). Batchmate: food + T-shirt. Guest: food only. Child over 5: food. Under 5: free. */
export const FEES = { member: 1000, guest: 500, kidOver5: 500, kidUnder5: 0 } as const;
