import React from 'react';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Check } from 'lucide-react';

interface SuccessContentProps {
  title: string;
  description: string[];
  onReturnToDashboard?: () => void;
  className?: string;
}

const SuccessContent: React.FC<SuccessContentProps> = ({
  title,
  description,
  onReturnToDashboard,
  className,
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center py-8 px-4 ${className || ''}`}
    >
      {/* Success Icon */}
      <div className="mb-8">
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center"
          style={{ backgroundColor: 'rgba(93, 212, 165, 0.2)' }}
        >
          <Check className="w-8 h-8 text-white" />
        </div>
      </div>

      {/* Success Text */}
      <div className="text-center space-y-4 mb-8">
        <h2 className="text-2xl font-medium text-white">{title}</h2>
        <div className="text-left space-y-2 text-sublabel max-w-md">
          {description.map((text, index) => (
            <p key={index}>{text}</p>
          ))}
        </div>
      </div>

      {/* Return Button */}
      {onReturnToDashboard && (
        <Button onClick={onReturnToDashboard} className="px-6">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Return to Dashboard
        </Button>
      )}
    </div>
  );
};

export default SuccessContent;
