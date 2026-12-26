import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  /** 오류 메시지(한국어 안내 포함)를 받는다. 패널에 표시하는 용도. */
  onError: (message: string) => void;
  /** 바뀌면 다시 자식을 렌더해 본다(예: 모델 파일 경로). */
  resetKey?: string;
}
interface State { failed: boolean }

/**
 * Canvas 안의 한 조각(모델 하나, 플러그인 Scene 하나)이 던진 오류가 페이지 전체를 하얗게 만들지 않게 막는다.
 * 실패한 조각은 3D 에서 빠지고(아무것도 그리지 않음), 나머지는 계속 렌더된다.
 */
export class SceneErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: unknown, _info: ErrorInfo) {
    this.props.onError(error instanceof Error ? error.message : String(error));
  }

  componentDidUpdate(prev: Props) {
    if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
