import { Component, type ErrorInfo, type ReactNode } from 'react';

interface SilentErrorBoundaryProps {
    name: string;
    children: ReactNode;
}

interface SilentErrorBoundaryState {
    hasError: boolean;
}

export class SilentErrorBoundary extends Component<
    SilentErrorBoundaryProps,
    SilentErrorBoundaryState
> {
    state: SilentErrorBoundaryState = { hasError: false };

    static getDerivedStateFromError(): SilentErrorBoundaryState {
        return { hasError: true };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error(`[FMP Widget Error: ${this.props.name}]`, error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return null;
        }
        return this.props.children;
    }
}
