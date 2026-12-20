import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/** ตัวดักจับข้อผิดพลาดระดับแอป เพื่อแสดงหน้าจอกู้คืนที่เป็นมิตรแทนหน้าขาว */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error('เกิดข้อผิดพลาดในคอมโพเนนต์:', error, info);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="flex min-h-dvh items-center justify-center p-6"
          style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
        >
          <div className="botanical-card max-w-md rounded-3xl p-6 text-center">
            <h1 className="text-xl font-bold">ขออภัย ระบบเกิดข้อผิดพลาดชั่วคราว</h1>
            <p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
              ข้อมูลของคุณที่บันทึกไว้ยังปลอดภัยในเครื่อง ลองโหลดหน้าใหม่อีกครั้งนะครับ
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="botanical-btn-primary mt-5 rounded-2xl px-6 py-3 text-sm font-semibold"
            >
              โหลดหน้าใหม่
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
