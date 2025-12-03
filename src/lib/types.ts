

import type { icons } from 'lucide-react';
import type { PaymentSlipData as IPaymentSlipData, CompanyDetails as ICompanyDetails, DeductionItem as IDeductionItem } from '@/components/PaymentSlipTemplate';

// Re-exporting to avoid circular dependencies
export type PaymentSlipData = IPaymentSlipData;
export type CompanyDetails = ICompanyDetails;
export type DeductionItem = IDeductionItem;

export type ClientCompany = {
    id: string;
    name: string;
};

export type CompanyPayslipEarning = {
  id: string;
  name: string;
  hours: number;
  rate: number;
  total: number;
};

export type CompanyPayslipDeduction = {
  id: string;
  name: string;
  amount: number;
};

export type StoredCompanyPayslip = {
    id: string;
    clientName: string;
    payslipNo?: string;
    payslipDate: string; // Stored as ISO string
    wagesFrom: string;  // Stored as ISO string
    wagesTo: string;    // Stored as ISO string
    earnings: CompanyPayslipEarning[];
    deductions: CompanyPayslipDeduction[];
    grossPay: number;
    totalDeductions: number;
    netPay: number;
    createdAt: string; // Stored as ISO string
    template?: string;
    imageData: string; // To store the JPG data URI
};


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
    autoLockDebit: boolean;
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
    aadharDataUrl?: string;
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
    aadharFile?: File;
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
    isSplit?: boolean;
};

export type SpecialDeduction = Omit<Transaction, 'type'>;


export type CreateTransactionPayload = {
    employeeIds: string[];
    type: 'Credit' | 'Debit';
    amount: number;
    date: string; // ISO string
    note?: string;
    categoryId?: string;
    attachmentFile?: File;
    attachmentDataUrl?: string;
    attachmentName?: string;
    signatureData?: string;
    remark?: string;
    isSplit?: boolean;
};

export type TransactionSplit = {
    employeeId: string;
    amount: number;
}


export type UpdateTransactionData = Omit<Partial<Transaction>, 'date'> & { id: string; date: string; attachmentFile?: File };


export type TransactionCategory = {
    id: string;
    name: string;
    icon: keyof typeof icons;
    color?: string;
    isSpecial?: boolean;
    hasCounter?: boolean;
}
export type NewCategoryData = Omit<TransactionCategory, 'id'>;

export type AutoBackupSettings = {
    enabled: boolean;
    frequency: 'daily' | 'weekly' | 'monthly';
    time: string;
    lastBackup: string | null;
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

export type NewReminderData = Omit<Reminder, 'id' | 'isCompleted' | 'attachmentDataUrl'> & { attachmentFile?: File };
export type UpdateReminderData = Partial<Omit<Reminder, 'id' | 'isCompleted' | 'attachmentDataUrl'>> & { id: string, attachmentFile?: File };
