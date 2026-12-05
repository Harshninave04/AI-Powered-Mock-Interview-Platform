import { WebcamProvider } from './_components/WebcamContext';

export default function InterviewLayout({ children }) {
  return <WebcamProvider>{children}</WebcamProvider>;
}
