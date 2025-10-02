import { Info } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface UsdcTooltipProps {
  className?: string;
  iconClassName?: string;
}

export default function UsdcTooltip({
  className,
  iconClassName,
}: UsdcTooltipProps) {
  return (
    <Tooltip delayDuration={200}>
      <TooltipTrigger asChild>
        <button
          type="button"
          className={`focus:outline-none focus:ring-2 focus:ring-borderActionCta focus:ring-opacity-50 rounded ${className || ''}`}
          aria-label="Information about USDC currency"
        >
          <Info className={`w-4 h-4 text-sublabel ${iconClassName || ''}`} />
        </button>
      </TooltipTrigger>
      <TooltipContent>
        <p>All $ values represent USDC, a USD-pegged stablecoin</p>
      </TooltipContent>
    </Tooltip>
  );
}
