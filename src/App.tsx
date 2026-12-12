import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { useQuizEngine } from './quiz/useQuizEngine';
import { PERSONALITIES } from './quiz/personalities';
import { buildPayload, flushOutbox, submitInBackground, submitResponse, type FeedbackAnswers } from './data/submission';
import { LandingPage } from './components/LandingPage';
import { QuizIntro } from './components/QuizIntro';
import { QuizQuestion } from './components/QuizQuestion';
import { Calculating } from './components/Calculating';
import { ResultReveal } from './components/ResultReveal';
import { FeedbackForm } from './components/FeedbackForm';
import { ThankYouScreen } from './components/ThankYouScreen';

export function App() {
  const quiz = useQuizEngine();
  const { state } = quiz;
  const personality = state.result ? PERSONALITIES[state.result.personality] : null;
  // Shown whenever the server says responses are going to test/mock storage,
  // so test runs are never confused with real research data.
  const [dataMode, setDataMode] = useState<'live' | 'test' | 'mock' | null>(null);

  // Deliver any quiz responses that failed earlier (e.g. bad campus Wi-Fi).
  useEffect(() => {
    flushOutbox();
    const onOnline = () => flushOutbox();
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, []);

  // Record the completed quiz as soon as the result is revealed.
  useEffect(() => {
    if (state.stage !== 'result' || !state.responseId) return;
    const payload = buildPayload(state.responseId, 'quiz', state.answers, undefined, state.durationSec ?? undefined);
    submitInBackground(payload).then((r) => {
      if (r?.ok) setDataMode(r.mode);
    });
  }, [state.stage, state.responseId, state.answers, state.durationSec]);

  const submitFeedback = useCallback(
    async (feedback: FeedbackAnswers) => {
      const payload = buildPayload(state.responseId!, 'feedback', state.answers, feedback, state.durationSec ?? undefined);
      const result = await submitResponse(payload);
      if (result.ok) {
        setDataMode(result.mode);
        quiz.finishFeedback(true); // thank-you ONLY after the server accepted it
      }
      return result;
    },
    [state.responseId, state.answers, state.durationSec, quiz],
  );

  const accentStyle = personality
    ? ({
        '--accent': personality.color.base,
        '--accent-deep': personality.color.deep,
        '--accent-soft': personality.color.soft,
      } as CSSProperties)
    : undefined;

  let screen;
  switch (state.stage) {
    case 'landing':
      screen = <LandingPage onStart={() => quiz.go('intro')} />;
      break;
    case 'intro':
      screen = <QuizIntro onBegin={quiz.begin} onBack={() => quiz.go('landing')} />;
      break;
    case 'quiz':
      screen = (
        <QuizQuestion
          question={quiz.question}
          index={state.index}
          total={quiz.total}
          selected={state.answers[quiz.question.id]}
          direction={state.direction}
          onSelect={(optionId) => quiz.select(quiz.question.id, optionId)}
          onNext={quiz.next}
          onBack={quiz.back}
        />
      );
      break;
    case 'calculating':
      screen = <Calculating onDone={quiz.reveal} />;
      break;
    case 'result':
      screen = personality && <ResultReveal key={state.responseId} personality={personality} onContinue={() => quiz.go('feedback')} onRetake={quiz.retake} />;
      break;
    case 'feedback':
      screen = personality && <FeedbackForm personality={personality} onSubmit={submitFeedback} onSkip={() => quiz.finishFeedback(false)} />;
      break;
    case 'thanks':
      screen = personality && <ThankYouScreen personality={personality} feedbackSubmitted={state.feedbackSubmitted} onRetake={quiz.retake} />;
      break;
  }

  return (
    <div className="app" style={accentStyle}>
      {(dataMode === 'test' || dataMode === 'mock') && (
        <div className="test-badge" role="note">
          Test mode: not real research data
        </div>
      )}
      {screen}
    </div>
  );
}
