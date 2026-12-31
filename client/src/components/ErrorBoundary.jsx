import React from 'react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering issue' };
  }

  componentDidCatch(error) {
    console.error('[UI Boundary]', error);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="flex h-full w-full items-center justify-center bg-slate-900/90 p-6 text-center text-white">
          <div className="max-w-sm rounded-2xl border border-amber-400/40 bg-slate-950/90 p-6 shadow-2xl">
            <h3 className="font-display text-xl font-bold text-amber-300">Classroom Render Fallback</h3>
            <p className="mt-2 text-sm text-slate-300">{this.state.message}</p>
            <button
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="mt-4 rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950"
            >
              Retry View
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
