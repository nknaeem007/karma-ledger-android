

import type { icons } from 'lucide-react';
import type { PaymentSlipData as IPaymentSlipData, CompanyDetails as ICompanyDetails } from '@/components/PaymentSlipTemplate';

// Re-exporting to avoid circular dependencies
export type PaymentSlipData = IPaymentSlipData;
export type CompanyDetails = ICompanyDetails;


export type ProtectedAction = 
    | 'deleteEmployee'
    | 'deleteTransaction'
    | 'clearDebit'
    | 'changeSlipStatus'
    | 'deleteSlip'
    | 'resetData'
    | 'forceCloseEmi';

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
};

export type NewEmployeeData = {
    name: string;
    mobileNumber?: string;
    company?: string;
    group?: string;
    notes?: string;
    avatarFile?: File;
};

export type RecurringTransactionConfig = {
    isRecurring: boolean;
    installments: number;
    scheduleType: 'default' | 'custom';
    frequency?: 'default' | 'daily' | 'weekly' | 'every_15_days' | 'monthly';
    startDate?: string;
    startTime?: string;
};

export type Transaction = {
    id: string;
    employeeId: string;
    type: 'Credit' | 'Debit';
    amount: number;
    date: string | Date;
    note: string;
    categoryId?: string;
    categoryName?: string;
    categoryIcon?: keyof typeof icons;
    categoryColor?: string;
    signatureData?: string;
    remark?: string;
    attachmentDataUrl?: string;
    attachmentName?: string;
    isDiscarded?: boolean;
    discardRemark?: string;
    counterValue?: number;
    totalInstallments?: number;
    recurringId?: string; // To group recurring transactions
};

export type NewTransactionData = {
    employeeIds: string[];
    type: 'Credit' | 'Debit';
    amount: number;
    date: string;
    note?: string;
    categoryId?: string;
    attachmentFile?: File;
    recurring?: RecurringTransactionConfig;
};

export type UpdateTransactionData = Partial<Omit<Transaction, 'id' | 'employeeId'>> & { id: string, employeeId: string, attachmentFile?: File };


export type TransactionCategory = {
    id: string;
    name: string;
    icon: keyof typeof icons;
    color?: string;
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

export type SlipStatus = 'Paid' | 'Pending' | 'Hold' | 'Partially Paid';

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

    

    
