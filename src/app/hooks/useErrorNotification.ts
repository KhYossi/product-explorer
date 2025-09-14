import { useCallback } from 'react';
import { toast } from 'sonner';

export interface ErrorNotificationOptions {
  title?: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  duration?: number;
  persistent?: boolean;
}

export const useErrorNotification = () => {
  const notifyError = useCallback(
    (error: Error | string, options: ErrorNotificationOptions = {}) => {
      const message = typeof error === 'string' ? error : error.message;
      const {
        title = 'Something went wrong',
        description = message,
        action,
        duration = 5000,
        persistent = false,
      } = options;

      const toastOptions: Record<string, unknown> = {
        description,
        duration: persistent ? Infinity : duration,
        action: action
          ? {
              label: action.label,
              onClick: action.onClick,
            }
          : undefined,
      };

      return toast.error(title, toastOptions);
    },
    []
  );

  const notifySuccess = useCallback(
    (message: string, options: Omit<ErrorNotificationOptions, 'title'> = {}) => {
      const { description, action, duration = 3000 } = options;

      const toastOptions: Record<string, unknown> = {
        description,
        duration,
        action: action
          ? {
              label: action.label,
              onClick: action.onClick,
            }
          : undefined,
      };

      return toast.success(message, toastOptions);
    },
    []
  );

  const notifyWarning = useCallback(
    (message: string, options: Omit<ErrorNotificationOptions, 'title'> = {}) => {
      const { description, action, duration = 4000 } = options;

      const toastOptions: Record<string, unknown> = {
        description,
        duration,
        action: action
          ? {
              label: action.label,
              onClick: action.onClick,
            }
          : undefined,
      };

      return toast.warning(message, toastOptions);
    },
    []
  );

  const notifyInfo = useCallback(
    (message: string, options: Omit<ErrorNotificationOptions, 'title'> = {}) => {
      const { description, action, duration = 3000 } = options;

      const toastOptions: Record<string, unknown> = {
        description,
        duration,
        action: action
          ? {
              label: action.label,
              onClick: action.onClick,
            }
          : undefined,
      };

      return toast.info(message, toastOptions);
    },
    []
  );

  const dismissAll = useCallback(() => {
    toast.dismiss();
  }, []);

  return {
    notifyError,
    notifySuccess,
    notifyWarning,
    notifyInfo,
    dismissAll,
  };
};

// Predefined error notifications
export const useCommonErrorNotifications = () => {
  const { notifyError, notifyWarning } = useErrorNotification();

  const notifyNetworkError = useCallback(() => {
    notifyError('Network connection failed', {
      description: 'Please check your internet connection and try again.',
      action: {
        label: 'Retry',
        onClick: () => window.location.reload(),
      },
      persistent: true,
    });
  }, [notifyError]);

  const notifyServerError = useCallback(() => {
    notifyError('Server error', {
      description: 'Our servers are experiencing issues. Please try again in a moment.',
      action: {
        label: 'Retry',
        onClick: () => window.location.reload(),
      },
      duration: 8000,
    });
  }, [notifyError]);

  const notifyValidationError = useCallback(
    (message: string) => {
      notifyWarning('Invalid input', {
        description: message,
        duration: 4000,
      });
    },
    [notifyWarning]
  );

  const notifyPermissionError = useCallback(() => {
    notifyError('Permission denied', {
      description: 'You do not have permission to perform this action.',
      duration: 5000,
    });
  }, [notifyError]);

  return {
    notifyNetworkError,
    notifyServerError,
    notifyValidationError,
    notifyPermissionError,
  };
};
