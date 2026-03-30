/**
 * Support ticket model interface
 */
export interface SupportTicket {
  _id: string;
  userEmail?: string;
  userName?: string;
  message: string;
  status?: 'open' | 'solved' | 'closed';
  createdAt?: string;
  updatedAt?: string;
}

