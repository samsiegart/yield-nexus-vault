import React from 'react';
import { Info } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface GasFeesDisplayProps {
  className?: string;
}

const GasFeesDisplay: React.FC<GasFeesDisplayProps> = ({ className = '' }) => {
  return (
    <div className={`flex items-center justify-between ${className}`}>
      <span className="text-sublabel">Gas Fees:</span>
      <div className="flex items-center gap-2">
        <span className="text-textSuccess">Free (Beta, Limited Time)</span>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              className="focus:outline-none focus:ring-2 focus:ring-borderActionCta focus:ring-opacity-50 rounded"
              aria-label="Information about gas fees"
              tabIndex={-1}
            >
              <Info className="w-4 h-4 text-sublabel" />
            </button>
          </TooltipTrigger>
          <TooltipContent
            className="max-w-sm"
            avoidCollisions={true}
            collisionPadding={16}
            sideOffset={8}
          >
            <p className="break-words">
              Ymax is covering gas fees for a limited time during our Beta. In
              the future, you will be responsible for gas fees, which vary by
              network conditions.
            </p>
          </TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
};

export default GasFeesDisplay;
