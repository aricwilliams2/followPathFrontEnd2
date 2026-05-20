import { createPortal } from 'react-dom';

type AnswerAlertToastProps = {
  variant: 'ok' | 'bad';
  title: string;
  detail?: string;
  onDismiss: () => void;
};

export function AnswerAlertToast({ variant, title, detail, onDismiss }: AnswerAlertToastProps) {
  return createPortal(
    <div className="answer-alert-layer">
      {/* Light scrim keeps focus without hiding the mission art */}
      <button type="button" className="answer-alert-dismiss-area" aria-label="Dismiss message" onClick={onDismiss} />
      <div
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
        className={`answer-alert answer-alert--${variant} ftp-alert-pop`}
      >
        <span className="answer-alert__glyph" aria-hidden>
          {variant === 'ok' ? '★' : '!'}
        </span>
        <div className="answer-alert__text">
          <strong className="answer-alert__title">{title}</strong>
          {detail ? <p className="answer-alert__detail">{detail}</p> : null}
        </div>
        <button type="button" className="answer-alert__close" onClick={onDismiss}>
          OK
        </button>
      </div>
    </div>,
    document.body,
  );
}
