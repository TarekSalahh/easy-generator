interface AlertProps {
  message: string;
  variant?: 'error' | 'success';
}

export function Alert({ message, variant = 'error' }: AlertProps) {
  const styles = {
    error: 'bg-red-50 border-red-200 text-red-700',
    success: 'bg-green-50 border-green-200 text-green-700',
  };

  return (
    <div
      role="alert"
      className={`rounded-lg border px-4 py-3 text-sm ${styles[variant]}`}
    >
      {message}
    </div>
  );
}
