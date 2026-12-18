import type { ReactNode } from 'react';

interface ContainerFormatProps {
  variant?: 'primary' | 'flat';
  className?: string;
  onClick?: () => void;
  children: ReactNode;
}

// Contenedor estándar: plano en lectura continua y glass en tarjetas principales
export function ContainerFormat({ variant = 'flat', className = '', onClick, children }: ContainerFormatProps) {
  const variantClass = variant === 'primary' ? 'container-primary' : '';
  return <section className={`${variantClass} ${className}`.trim() || undefined} onClick={onClick}>{children}</section>;
}
