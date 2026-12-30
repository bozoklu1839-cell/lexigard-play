import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Beklenmeyen bir hata oluştu.' };
  }

  componentDidCatch(error: Error) {
    console.error('KROMAX ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#0C1016] p-6 text-slate-100">
          <div className="w-full max-w-md rounded-2xl border border-white/12 bg-[#131A24] p-6 text-center">
            <h1 className="font-display text-2xl font-bold text-white">Bir Sorun Oluştu</h1>
            <p className="mt-2 text-sm text-slate-400">
              Uygulama beklenmeyen bir hatayla karşılaştı. Sayfayı yenileyerek kaldığın yerden devam edebilirsin.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-lg bg-[#D4AF6A] px-5 py-2.5 text-sm font-bold text-[#0C1016] hover:bg-[#E5C484] cursor-pointer"
            >
              Sayfayı Yenile
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
