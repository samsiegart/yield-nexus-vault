import React, { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';

interface IconProps {
  name: string;
  size?: number;
  className?: string;
  color?: string;
  strokeColor?: string;
  preserveColors?: boolean;
}

const Icon: React.FC<IconProps> = ({
  name,
  size = 24,
  className,
  color = 'currentColor',
  strokeColor,
  preserveColors = false,
}) => {
  const [svgContent, setSvgContent] = useState<string>('');

  useEffect(() => {
    const loadSvg = async () => {
      try {
        const response = await fetch(`/ui-icons/${name}.svg`, {
          // Enable browser caching
          cache: 'force-cache',
        });
        const svgText = await response.text();
        setSvgContent(svgText);
      } catch (error) {
        console.error(`Failed to load icon: ${name}`, error);
      }
    };

    loadSvg();
  }, [name]);

  if (!svgContent) {
    return <div style={{ width: size, height: size }} />;
  }

  // Check if we're using a gradient class
  const isGradient =
    className?.includes('text-brand-gradient') ||
    className?.includes('bg-brand-gradient');

  // Create a wrapper div with the SVG content
  return (
    <div
      className={cn('inline-flex items-center justify-center', className)}
      style={{
        width: size,
        height: size,
        color: color,
      }}
      dangerouslySetInnerHTML={{
        __html: preserveColors
          ? svgContent
              .replace(/width="[^"]*"/g, 'width="100%"')
              .replace(/height="[^"]*"/g, 'height="100%"')
          : isGradient
            ? svgContent
                .replace(/width="[^"]*"/g, 'width="100%"')
                .replace(/height="[^"]*"/g, 'height="100%"')
            : svgContent
                .replace(/fill="[^"]*"/g, `fill="${color}"`)
                .replace(
                  /stroke="[^"]*"/g,
                  strokeColor ? `stroke="${strokeColor}"` : 'stroke="none"',
                )
                .replace(/width="[^"]*"/g, 'width="100%"')
                .replace(/height="[^"]*"/g, 'height="100%"'),
      }}
    />
  );
};

export default Icon;
