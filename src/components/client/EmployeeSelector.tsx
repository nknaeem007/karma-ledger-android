
"use client";

import * as React from 'react';
import Select from 'react-select';
import makeAnimated from 'react-select/animated';
import { useTheme } from 'next-themes';
import type { Employee } from '@/lib/types';

const animatedComponents = makeAnimated();

interface EmployeeSelectorProps {
  employees: Employee[];
  value: string;
  onChange: (value: string) => void;
  instanceId: string;
}

const EmployeeSelector: React.FC<EmployeeSelectorProps> = ({ employees, value, onChange, instanceId }) => {
    const { theme } = useTheme();
    const options = employees.map(e => ({ value: e.id, label: e.name }));
    const selectedOption = options.find(o => o.value === value) || null;

    const selectStyles = {
        control: (base: any, state: any) => ({
            ...base,
            backgroundColor: 'hsl(var(--background))',
            borderColor: state.isFocused ? 'hsl(var(--ring))' : 'hsl(var(--input))',
            boxShadow: state.isFocused ? '0 0 0 1px hsl(var(--ring))' : 'none',
            '&:hover': {
                borderColor: 'hsl(var(--ring))'
            }
        }),
        menu: (base: any) => ({
            ...base,
            backgroundColor: 'hsl(var(--background))',
            zIndex: 50,
        }),
        option: (base: any, state: any) => ({
            ...base,
            backgroundColor: state.isSelected ? 'hsl(var(--primary))' : state.isFocused ? 'hsl(var(--accent))' : 'hsl(var(--background))',
            color: state.isSelected ? 'hsl(var(--primary-foreground))' : 'hsl(var(--foreground))',
             '&:hover': {
                backgroundColor: 'hsl(var(--accent))'
            }
        }),
        singleValue: (base: any) => ({ ...base, color: 'hsl(var(--foreground))' }),
        input: (base: any) => ({ ...base, color: 'hsl(var(--foreground))' }),
    };

    return (
        <Select
            instanceId={instanceId}
            options={options}
            value={selectedOption}
            onChange={(option) => onChange(option ? option.value : '')}
            components={animatedComponents}
            styles={selectStyles}
            placeholder="Select employee"
            isClearable
        />
    )
};

export default EmployeeSelector;
