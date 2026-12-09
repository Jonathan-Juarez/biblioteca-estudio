import type { ReactNode } from 'react';

interface ContainerFormatProps {
  variant?: 'primary' | 'flat';
  className?: string;
  children: ReactNode;
}

  // Contenedor principal estándar; por defecto plano para lectura limpia
  export function ContainerFormat({ variant = 'flat', className = '', children }: ContainerFormatProps) {
    const variantClass = variant === 'primary' ? 'container-primary' : '';
    return <section className={`${variantClass} ${className}`.trim()}>{children}</section>;
  }
