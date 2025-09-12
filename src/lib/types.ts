
import type { icons } from 'lucide-react';
import type { PaymentSlipData } from '@/components/PaymentSlipTemplate';

export type Employee = {
    id: string;
    name: string;
    mobileNumber?: string;
    company?: string;
    group?: string;
    notes?: string;
    balance: number;
    lastPayment: string;
    avatar: string;
    initials: string;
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
    attachment?: any;
    categoryId?: string;
    categoryName?: string;
    categoryIcon?: keyof typeof icons;
    categoryColor?: string;
    signatureData?: string; // base64 data URI for signature
};

export type NewTransactionData = Omit<Transaction, 'id'>;
export type UpdateTransactionData = Partial<Omit<Transaction, 'id'>> & { id: string };


export type TransactionCategory = {
    id: string;
    name: string;
    icon: keyof typeof icons;
    color?: string;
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
  signed?: boolean;
  signatureData?: string; // Will store the signature-only image
  signatureTimestamp?: string;
  remark?: string;
};
