

export const initialEmployeesRaw = [
  {
    id: '1',
    name: 'Ramesh Kumar',
    mobileNumber: '9876543210',
    company: 'BuildCo',
    group: 'Team A',
    lastPayment: '2023-10-25',
    avatar: 'https://images.unsplash.com/flagged/photo-1595514191830-3e96a518989b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3NDE5ODJ8MHwxfHNlYXJjaHw5fHxwZXJzb24lMjBwb3J0cmFpdHxlbnwwfHx8fDE3NTgwMzk0MTh8MA&ixlib=rb-4.1.0&q=80&w=1080',
    initials: 'RK'
  },
  {
    id: '2',
    name: 'Suresh Singh',
    mobileNumber: '9876543211',
    company: 'InfraWorks',
    group: 'Team B',
    lastPayment: '2023-10-24',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3NDE5ODJ8MHwxfHNlYXJjaHwyfHxwZXJzb24lMjBwb3J0cmFpdHxlbnwwfHx8fDE3NTgwMzk0MTh8MA&ixlib=rb-4.1.0&q=80&w=1080',
    initials: 'SS'
  },
  {
    id: '3',
    name: 'Priya Sharma',
    mobileNumber: '9876543212',
    company: 'BuildCo',
    group: 'Team A',
    lastPayment: '2023-10-23',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3NDE5ODJ8MHwxfHNlYXJjaHw2fHxwZXJzb24lMjBwb3J0cmFpdHxlbnwwfHx8fDE3NTgwMzk0MTh8MA&ixlib=rb-4.1.0&q=80&w=1080',
    initials: 'PS'
  },
  {
    id: '4',
    name: 'Amit Patel',
    mobileNumber: '9876543213',
    company: 'InfraWorks',
    group: 'Team C',
    lastPayment: '2023-10-22',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3NDE5ODJ8MHwxfHNlYXJjaHwxMHx8cGVyc29uJTIwcG9ydHJhaXR8ZW58MHx8fHwxNzU4MDM5NDE4fDA&ixlib=rb-4.1.0&q=80&w=1080',
    initials: 'AP'
  },
  {
    id: '5',
    name: 'Sunita Devi',
    mobileNumber: '9876543214',
    company: 'ConstructX',
    group: 'Team A',
    lastPayment: '2023-10-28',
    avatar: 'https://images.unsplash.com/photo-1600180758890-6b94519a8ba6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3NDE5ODJ8MHwxfHNlYXJjaHwxfHxwZXJzb24lMjBwb3J0cmFpdHxlbnwwfHx8fDE3NTgwMzk0MTh8MA&ixlib=rb-4.1.0&q=80&w=1080',
    initials: 'SD'
  },
  {
    id: '6',
    name: 'Vikram Rathore',
    mobileNumber: '9876543215',
    company: 'BuildCo',
    group: 'Team B',
    lastPayment: '2023-10-27',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3NDE5ODJ8MHwxfHNlYXJjaHw3fHxwZXJzb24lMjBwb3J0cmFpdHxlbnwwfHx8fDE3NTgwMzk0MTh8MA&ixlib=rb-4.1.0&q=80&w=1080',
    initials: 'VR'
  },
];

export const initialTransactions = [
    { id: 't1', employeeId: '1', type: 'Credit', amount: 2500, date: '2024-05-20T10:00:00.000Z', note: 'Weekly Salary', categoryId: 'salary', categoryName: 'Salary', categoryIcon: 'Landmark', categoryColor: '#22c55e' },
    { id: 't2', employeeId: '1', type: 'Debit', amount: 500, date: '2024-05-22T14:30:00.000Z', note: 'Advance for tools', categoryId: 'advance', categoryName: 'Advance', categoryIcon: 'Coins', categoryColor: '#f97316' },
    { id: 't3', employeeId: '2', type: 'Credit', amount: 2500, date: '2024-05-13T10:00:00.000Z', note: 'Weekly Salary', categoryId: 'salary', categoryName: 'Salary', categoryIcon: 'Landmark', categoryColor: '#22c55e' },
    { id: 't4', employeeId: '4', type: 'Debit', amount: 150, date: '2024-05-15T12:00:00.000Z', note: 'Lunch expense', categoryId: 'food', categoryName: 'Food & Drinks', categoryIcon: 'UtensilsCrossed', categoryColor: '#db2777' },
    { id: 't5', employeeId: '2', type: 'Credit', amount: 1250, date: '2023-10-24T10:00:00.000Z', note: 'Old Salary', categoryId: 'salary', categoryName: 'Salary', categoryIcon: 'Landmark', categoryColor: '#22c55e' },
    { id: 't6', employeeId: '4', type: 'Debit', amount: 200, date: '2023-10-22T12:00:00.000Z', note: 'Old Lunch expense', categoryId: 'food', categoryName: 'Food & Drinks', categoryIcon: 'UtensilsCrossed', categoryColor: '#db2777' },
    { id: 't7', employeeId: '5', type: 'Credit', amount: 750, date: '2023-10-28T10:00:00.000Z', note: 'Old Salary', categoryId: 'salary', categoryName: 'Salary', categoryIcon: 'Landmark', categoryColor: '#22c55e' },
    { id: 't8', employeeId: '6', type: 'Debit', amount: 150, date: '2023-10-27T12:00:00.000Z', note: 'Old Lunch expense', categoryId: 'food', categoryName: 'Food & Drinks', categoryIcon: 'UtensilsCrossed', categoryColor: '#db2777' },
];


export const initialCategories = {
    credit: [
        { id: 'salary', name: 'Salary', icon: 'Landmark' as const, color: '#22c55e', hasCounter: false },
        { id: 'bonus', name: 'Bonus / Incentive', icon: 'Star' as const, color: '#f59e0b', hasCounter: false },
        { id: 'reimbursement', name: 'Reimbursement', icon: 'Receipt' as const, color: '#14b8a6', hasCounter: false },
        { id: 'settlement', name: 'Settlement', icon: 'ShieldCheck' as const, color: '#3b82f6', hasCounter: false },

    ],
    debit: [
        { id: 'advance', name: 'Salary Advance', icon: 'Coins' as const, color: '#f97316', hasCounter: false },
        { id: 'food', name: 'Food & Drinks', icon: 'UtensilsCrossed' as const, color: '#db2777', hasCounter: false },
        { id: 'loan', name: 'Loan EMI', icon: 'Banknote' as const, color: '#ef4444', hasCounter: true },
        { id: 'other', name: 'Other Deduction', icon: 'CircleOff' as const, color: '#8b5cf6', hasCounter: false },
        { id: 'negative_balance', name: 'Salary Shortfall', icon: 'AlertTriangle' as const, color: '#f43f5e', hasCounter: false },
    ]
};

    