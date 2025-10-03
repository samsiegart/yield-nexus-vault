import React from 'react';

interface ProgressContentProps {
  title: string;
  description: string[];
  className?: string;
}

const ProgressContent: React.FC<ProgressContentProps> = ({
  title,
  description,
  className,
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center py-8 px-4 ${className || ''}`}
    >
      {/* Loading Spinner */}
      <div className="mb-8">
        <div className="relative w-16 h-16">
          {/* Spinning dots */}
          <div className="absolute inset-0 animate-spin">
            <div
              className="absolute w-3 h-3 rounded-full top-0 left-1/2 transform -translate-x-1/2"
              style={{ backgroundColor: '#5DD4A5' }}
            />
            <div
              className="absolute w-3 h-3 rounded-full top-1/2 right-0 transform -translate-y-1/2"
              style={{ backgroundColor: '#5DD4A5', opacity: 0.7 }}
            />
            <div
              className="absolute w-3 h-3 rounded-full bottom-0 left-1/2 transform -translate-x-1/2"
              style={{ backgroundColor: '#5DD4A5', opacity: 0.5 }}
            />
            <div
              className="absolute w-3 h-3 rounded-full top-1/2 left-0 transform -translate-y-1/2"
              style={{ backgroundColor: '#5DD4A5', opacity: 0.3 }}
            />
          </div>
        </div>
      </div>

      {/* Progress Text */}
      <div className="text-center space-y-4">
        <h2 className="text-2xl font-medium text-white">{title}</h2>
        <div className="text-left space-y-2 text-sublabel">
          {description.map((text, index) => (
            <p key={index}>{text}</p>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ProgressContent;
