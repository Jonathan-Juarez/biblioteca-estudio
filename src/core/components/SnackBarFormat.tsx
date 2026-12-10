import { useEffect, useState } from 'react';
import styles from './snack-bar-format.module.css';

export interface SnackBarFormatProps {
  message: string;
  type?: 'success' | 'error' | 'warning' | 'info';
  onClose?: () => void;
}

// Muestra notificaciones flotantes de retroalimentación
export function SnackBarFormat({ message, type = 'info', onClose }: SnackBarFormatProps) {
  const [visible, setVisible] = useState(Boolean(message));

  useEffect(() => {
    Promise.resolve().then(() => setVisible(Boolean(message)));
    if (!message) return;
    const timer = setTimeout(() => { setVisible(false); onClose?.(); }, 5000);
    return () => clearTimeout(timer);
  }, [message, onClose]);

  if (!message || !visible) return null;

  return (
    <div className={`${styles.snackbar} ${styles[type]}`} role={type === 'error' ? 'alert' : 'status'}>
      <span>{message}</span>
      <button type="button" className={styles.closeBtn} onClick={() => { setVisible(false); onClose?.(); }} aria-label="Cerrar">×</button>
    </div>
  );
}
