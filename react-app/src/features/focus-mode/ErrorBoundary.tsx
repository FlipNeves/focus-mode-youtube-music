import { Component, type ErrorInfo, type ReactNode } from "react";
import { t } from "../../i18n";

interface Props {
    children: ReactNode;
    onClose?: () => void;
}

interface State {
    hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
    state: State = { hasError: false };

    static getDerivedStateFromError(): State {
        return { hasError: true };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('[Focus Mode Error]', error, errorInfo);
    }

    private handleClose = () => {
        this.setState({ hasError: false });
        this.props.onClose?.();
    };

    render() {
        if (this.state.hasError) {
            return (
                <div
                    style={{
                        position: 'fixed',
                        inset: 0,
                        zIndex: 9999,
                        background: 'rgba(5, 6, 12, 0.78)',
                        backdropFilter: 'blur(12px)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: 20,
                        fontFamily: "'Roboto', 'Arial', sans-serif",
                    }}
                >
                    <div
                        role="alertdialog"
                        aria-modal="true"
                        style={{
                            width: 'min(420px, 100%)',
                            padding: 26,
                            borderRadius: 22,
                            background: 'rgba(14, 15, 23, 0.92)',
                            border: '1px solid var(--fmp-surface-border, rgba(255, 255, 255, 0.13))',
                            boxShadow: '0 24px 64px rgba(0, 0, 0, 0.56)',
                            backdropFilter: 'blur(22px)',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 10,
                            color: '#ffffff',
                            textAlign: 'center',
                        }}
                    >
                        <p style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{t('errorTitle')}</p>
                        <p style={{ margin: 0, fontSize: 14, color: 'rgba(255, 255, 255, 0.72)', lineHeight: 1.5 }}>
                            {t('errorDescription')}
                        </p>
                        <button
                            type="button"
                            onClick={this.handleClose}
                            style={{
                                marginTop: 8,
                                padding: '9px 20px',
                                borderRadius: 999,
                                border: '1px solid rgba(255, 255, 255, 0.14)',
                                background: 'rgba(255, 255, 255, 0.08)',
                                color: '#ffffff',
                                cursor: 'pointer',
                                fontSize: 13.5,
                                fontWeight: 600,
                            }}
                        >
                            {t('close')}
                        </button>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}
