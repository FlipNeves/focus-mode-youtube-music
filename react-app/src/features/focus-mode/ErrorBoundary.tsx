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
                        background: 'rgba(0, 0, 0, 0.92)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 12,
                        padding: 20,
                        color: 'white',
                        textAlign: 'center',
                    }}
                >
                    <p style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>{t('errorTitle')}</p>
                    <p style={{ margin: 0, fontSize: 14, opacity: 0.75 }}>{t('errorDescription')}</p>
                    <button
                        type="button"
                        onClick={this.handleClose}
                        style={{
                            marginTop: 8,
                            padding: '8px 18px',
                            borderRadius: 20,
                            border: '1px solid rgba(255,255,255,0.2)',
                            background: 'rgba(255,255,255,0.1)',
                            color: 'white',
                            cursor: 'pointer',
                            fontSize: 14,
                        }}
                    >
                        {t('close')}
                    </button>
                </div>
            );
        }
        return this.props.children;
    }
}
