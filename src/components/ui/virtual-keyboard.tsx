
"use client";

import { Button } from './button';
import { ChevronLeft } from 'lucide-react';

interface VirtualKeyboardProps {
  onInput: (char: string) => void;
  onDelete: () => void;
}

export const VirtualKeyboard: React.FC<VirtualKeyboardProps> = ({ onInput, onDelete }) => {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

  return (
    <div className="grid grid-cols-3 gap-2">
      {keys.slice(0, 9).map((key) => (
        <Button
          key={key}
          type="button"
          variant="outline"
          className="h-14 text-xl"
          onClick={() => onInput(key)}
        >
          {key}
        </Button>
      ))}
       <div /> 
      <Button
          key="0"
          type="button"
          variant="outline"
          className="h-14 text-xl"
          onClick={() => onInput('0')}
        >
        0
      </Button>
      <Button type="button" variant="outline" className="h-14" onClick={onDelete}>
        <ChevronLeft className="h-6 w-6" />
      </Button>
    </div>
  );
};
