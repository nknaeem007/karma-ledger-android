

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
    | 'resetData';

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
    counterValue?: number;
    totalInstallments?: number;
    attachmentDataUrl?: string;
    attachmentName?: string;
    isDiscarded?: boolean;
    discardRemark?: string;
};

export type NewTransactionData = Omit<Transaction, 'id'> & { 
    attachmentFile?: File;
    recurring?: RecurringSettings;
};
export type UpdateTransactionData = Partial<Omit<Transaction, 'id'>> & { id: string, attachmentFile?: File };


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

export type PendingInstallment = {
    employee: Employee;
    category: TransactionCategory;
    lastCounterValue: number;
    nextCounterValue: number;
    totalInstallments?: number;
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


export type RecurringSettings = {
    enabled: boolean;
    firstPaymentDate: string;
    firstPaymentTime: string;
    numberOfInstallments?: number;
    frequency: 'weekly' | '15-days' | 'monthly';
}

    