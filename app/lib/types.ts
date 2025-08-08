export type TransferItem = {
  id: string;
  title: string;
  link: string;
  pubDate: string;
  source: string;
  author?: string;
  image?: string;
  league: string;
  status: 'Rumour' | 'Update' | 'Confirmed';
  summary?: string;
  ai?: {
    player?: string;
    fromClub?: string;
    toClub?: string;
    fee?: number;
    currency?: string;
    contractYears?: number;
    position?: string;
    nationality?: string;
    confidence: number;
    short?: string;
  };
};
