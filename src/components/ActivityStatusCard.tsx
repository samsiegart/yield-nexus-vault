import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock } from 'lucide-react';

interface ActivityStatusCardProps {
  title: string;
  message: string;
  showIcon?: boolean;
  messageClassName?: string;
  error?: unknown;
}

export const ActivityStatusCard: React.FC<ActivityStatusCardProps> = ({
  title,
  message,
  showIcon = false,
  messageClassName = 'text-slate-400',
  error,
}) => {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-white flex items-center space-x-2">
            {showIcon && <Clock className="w-5 h-5" />}
            <span>{title}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className={messageClassName}>{message}</p>
          {error && (
            <pre className="mt-2 text-xs text-slate-500 overflow-auto">
              {error instanceof Error ? error.message : String(error)}
            </pre>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
