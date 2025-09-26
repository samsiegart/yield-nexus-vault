import React from 'react';
import Icon from '@/components/ui/icon';

interface DataStateProps {
  title: string;
  message: string;
  iconName?: string;
  action?: React.ReactNode;
}

export const LoadingState: React.FC<
  Pick<DataStateProps, 'title' | 'message'>
> = ({ title, message }) => (
  <div className="text-center py-8">
    <Icon name="coin-line" size={32} color="white" />
    <h4 className="text-md font-medium text-white mb-1">{title}</h4>
    <p className="text-sublabel text-sm">{message}</p>
  </div>
);

export const ErrorState: React.FC<DataStateProps> = ({
  title,
  message,
  iconName = 'error-warning',
  action,
}) => (
  <div className="text-center py-8 space-y-3">
    <Icon name={iconName} size={32} color="white" />
    <div>
      <h4 className="text-md font-medium text-white mb-1">{title}</h4>
      <p className="text-sublabel text-sm">{message}</p>
    </div>
    {action}
  </div>
);
