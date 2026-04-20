import { Component, type ReactNode, type ErrorInfo } from 'react';
import { Sentry } from './sentry';
import './ErrorBoundary.css';

interface Props { children: ReactNode }
interface State { hasError: boolean }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    Sentry.captureException(error, { extra: { componentStack: info.componentStack } });
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="error-boundary">
        <div className="error-boundary__card" role="alert">
          <h1>Oeps.</h1>
          <p>Er ging iets mis. Laad de pagina opnieuw om verder te gaan.</p>
          <button onClick={() => window.location.reload()}>Ververs</button>
        </div>
      </div>
    );
  }
}
