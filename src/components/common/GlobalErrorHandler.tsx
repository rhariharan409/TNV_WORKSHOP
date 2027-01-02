import React, { useEffect, useRef } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { LANGUAGE_STORAGE_KEY, normalizeLanguageCode } from '../../lib/localization';
import { TRANSLATIONS, TranslationKey } from '../../i18n/translations';
import {
  APP_ERROR_EVENT,
  formatUserFriendlyError,
  GlobalErrorEventDetail,
} from '../../lib/authSession';

function getErrorBoundaryText(key: TranslationKey): string {
  try {
    const lang =
      typeof window !== 'undefined'
        ? normalizeLanguageCode(window.localStorage.getItem(LANGUAGE_STORAGE_KEY))
        : 'en';
    return TRANSLATIONS[lang][key] || TRANSLATIONS.en[key];
  } catch {
    return TRANSLATIONS.en[key];
  }
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Top-level React ErrorBoundary so render-time crashes show a clean recovery
 * prompt instead of a blank screen or silent logout.
 */
export class GlobalErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: formatUserFriendlyError(error, getErrorBoundaryText('errorBoundary.fallback')),
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('[GlobalErrorBoundary]', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-6">
          <div className="max-w-md w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-lg p-6 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-600 dark:text-red-400">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              {getErrorBoundaryText('errorBoundary.title')}
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-300 break-words">
              {this.state.errorMessage}
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleReset}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                {getErrorBoundaryText('errorBoundary.tryAgain')}
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                <RefreshCw className="w-4 h-4" />
                {getErrorBoundaryText('errorBoundary.reload')}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

function isIgnorableGlobalError(reasonOrMessage: unknown): boolean {
  const msg = formatUserFriendlyError(reasonOrMessage, '').toLowerCase();
  return (
    !msg ||
    msg.includes('resizeobserver loop') ||
    msg.includes('the user aborted a request') ||
    msg === 'aborterror'
  );
}

/**
 * Listens for unhandled promise rejections, uncaught runtime errors, and custom
 * app-level error events (`tnv:app-error`) and surfaces clear Toast alerts.
 */
export const GlobalErrorToastListener: React.FC = () => {
  const { showToast } = useToast();
  const { t } = useLanguage();
  const lastErrorRef = useRef<{ msg: string; time: number }>({ msg: '', time: 0 });

  useEffect(() => {
    const emitToast = (msg: string, severity: 'error' | 'warning' | 'info' = 'error') => {
      const now = Date.now();
      if (msg === lastErrorRef.current.msg && now - lastErrorRef.current.time < 2500) {
        return;
      }
      lastErrorRef.current = { msg, time: now };
      showToast(msg, severity, 6000);
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      if (isIgnorableGlobalError(event.reason)) return;
      console.error('[UnhandledRejection]', event.reason);
      emitToast(
        formatUserFriendlyError(event.reason, t('errorBoundary.networkUnexpected')),
        'error'
      );
    };

    const handleWindowError = (event: ErrorEvent) => {
      const candidate = event.error ?? event.message;
      if (isIgnorableGlobalError(candidate)) return;
      console.error('[GlobalError]', candidate);
      emitToast(
        formatUserFriendlyError(candidate, t('errorBoundary.appUnexpected')),
        'error'
      );
    };

    const handleAppError = (event: Event) => {
      const custom = event as CustomEvent<GlobalErrorEventDetail>;
      const detail = custom.detail;
      if (!detail?.message) return;
      emitToast(detail.message, detail.severity || 'error');
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    window.addEventListener('error', handleWindowError);
    window.addEventListener(APP_ERROR_EVENT, handleAppError);

    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      window.removeEventListener('error', handleWindowError);
      window.removeEventListener(APP_ERROR_EVENT, handleAppError);
    };
  }, [showToast, t]);

  return null;
};
