import React from 'react';

interface TermsOfServiceProps {
  variant?: 'transaction' | 'wallet-connect';
  className?: string;
}

const TermsOfService: React.FC<TermsOfServiceProps> = ({
  variant = 'transaction',
  className = '',
}) => {
  // TODO: Add Terms of Service link
  const termsLink = '#';
  const privacyLink = '#';

  if (variant === 'wallet-connect') {
    return (
      <div className={className}>
        By connecting your wallet, you agree to our{' '}
        <a
          href={termsLink}
          className="text-textActivated underline hover:opacity-80"
        >
          Terms of Service
        </a>{' '}
        and our{' '}
        <a
          href={privacyLink}
          className="text-textActivated underline hover:opacity-80"
        >
          Privacy Policy
        </a>
        .
      </div>
    );
  }

  return (
    <div className={`bg-card-bg p-4 rounded-lg mt-4 max-w-2xl ${className}`}>
      <div className="text-sublabel text-sm">
        By confirming this transaction, you authorize YMax to execute the
        transactions needed to complete your request and agree to the{' '}
        <a
          href={termsLink}
          className="text-textActivated underline hover:opacity-80"
        >
          Terms of Service
        </a>
        . All blockchain transactions carry risk, including the potential loss
        of funds.
      </div>
    </div>
  );
};

export default TermsOfService;
