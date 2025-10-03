
import type { icons } from 'lucide-react';
import type { PaymentSlipData as IPaymentSlipData, CompanyDetails as ICompanyDetails, DeductionItem as IDeductionItem } from '@/components/PaymentSlipTemplate';

// Re-exporting to avoid circular dependencies
export type PaymentSlipData = IPaymentSlipData;
export type CompanyDetails = ICompanyDetails;
export type DeductionItem = IDeductionItem;


export type ProtectedAction = 
    | 'deleteEmployee'
    | 'deleteTransaction'
    | 'clearDebit'
    | 'changeSlipStatus'
    | 'deleteSlip'
    | 'resetData'
    | 'removeAdminPassword';

export type SecurityQuestion = {
    question: string;
    answer: string;
};

export type PasswordSettings = {
    protectedActions: ProtectedAction[];
    securityQuestions: SecurityQuestion[];
};


export type Employee = {
    id: string;
    name: string;
    mobileNumber?: string;
    company?: string;
    group?: string;
    notes?: string;
    balance: number;
    lastPayment: string;
    avatar: string; // This will now be a placeholder URL
    avatarDataUrl?: string; // This will store the full-resolution image data URL
    initials: string;
    isIgnored?: boolean;
    isDebitLocked?: boolean;
};

export type NewEmployeeData = {
    name: string;
    mobileNumber?: string;
    company?: string;
    group?: string;
    notes?: string;
    avatarFile?: File;
};

export type Transaction = {
    id: string;
    employeeId: string;
    type: 'Credit' | 'Debit';
    amount: number;
    date: string;
    note: string;
    categoryId?: string;
    categoryName?: string;
    categoryIcon?: keyof typeof icons;
    categoryColor?: string;
    categoryInstanceCount?: number;
    signatureData?: string;
    remark?: string;
    attachmentDataUrl?: string;
    attachmentName?: string;
    isDiscarded?: boolean;
    discardRemark?: string;
};

export type JournalEntry = {
    id: string;
    employeeId: string;
    date: string;
    amount: number;
    note?: string;
    categoryId?: string;
    categoryName?: string;
    categoryIcon?: keyof typeof icons;
    categoryColor?: string;
    type: 'Debit';
}

export type CreateTransactionData = {
    id: string; // ID must be pre-generated
    employeeIds: string[];
    type: 'Credit' | 'Debit';
    amount: number;
    date: string; // ISO string
    note?: string;
    categoryId?: string;
    attachmentFile?: File;
    signatureData?: string;
    remark?: string;
};
export type NewTransactionData = Omit<CreateTransactionData, 'employeeIds'> & { employeeId: string; };


export type UpdateTransactionData = Partial<Omit<Transaction, 'id' | 'employeeId'>> & { id: string, employeeId: string, attachmentFile?: File, date?: Date | string, time?: string };


export type TransactionCategory = {
    id: string;
    name: string;
    icon: keyof typeof icons;
    color?: string;
    isSpecial?: boolean;
    hasCounter?: boolean;
}
export type NewCategoryData = Omit<TransactionCategory, 'id'>;

export type TransactionSplit = {
    employeeId: string;
    amount: number;
}

export type AutoBackupSettings = {
    enabled: boolean;
    frequency: 'daily' | 'weekly' | 'monthly';
    time: string;
};

export type SlipStatus = 'Paid' | 'Pending' | 'Minus' | 'Partially Paid' | 'Hold';

export type StoredSlip = {
  id: string;
  imageData: string; // base64 data URI for the JPG
  data: PaymentSlipData;
  timestamp: string;
  status: SlipStatus;
  signatureData?: string;
  remark?: string;
  signatureTimestamp?: string;
};

export type Reminder = {
  id: string;
  title: string;
  note: string;
  date: string; // ISO string for date and time
  isCompleted: boolean;
  attachmentDataUrl?: string;
  attachmentName?: string;
};

export type NewReminderData = Omit<Reminder, 'id' | 'isCompleted'> & { attachmentFile?: File };
export type UpdateReminderData = Partial<Omit<Reminder, 'id' | 'isCompleted'>> & { id: string, attachmentFile?: File };
