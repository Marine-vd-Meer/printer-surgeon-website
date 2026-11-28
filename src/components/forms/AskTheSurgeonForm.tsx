import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  CircleCheck,
  Loader2,
  RotateCcw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  askSurgeonSchema,
  DEVICE_CATEGORIES,
  extractFieldErrors,
  type DeviceCategory,
} from '@/lib/validation/enquirySchemas';
import TurnstileWidget from '@/components/forms/TurnstileWidget';

interface AskTheSurgeonFormProps {
  defaultCategory?: DeviceCategory;
  turnstileSiteKey?: string;
}

interface FormState {
  fullName: string;
  email: string;
  contactNumber: string;
  deviceCategory: DeviceCategory;
  makeAndModel: string;
  subject: string;
  question: string;
  website: string; // Honeypot field — stays empty for human visitors
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ps-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export default function AskTheSurgeonForm({
  defaultCategory = 'Printer',
  turnstileSiteKey = '',
}: AskTheSurgeonFormProps) {
  const formId = useId();
  const [values, setValues] = useState<FormState>({
    fullName: '',
    email: '',
    contactNumber: '',
    deviceCategory: defaultCategory,
    makeAndModel: '',
    subject: '',
    question: '',
    website: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetSignal, setTurnstileResetSignal] = useState(0);

  const startedAtRef = useRef<number>(Date.now());
  const idempotencyKeyRef = useRef<string>(generateIdempotencyKey());
  const submittingLockRef = useRef<boolean>(false);
  const fullNameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const applyPrefill = (rawQuestion: string) => {
      const trimmed = rawQuestion.trim();
      if (!trimmed) return;
      const autoSubject =
        trimmed.length > 60 ? `${trimmed.slice(0, 57).trim()}...` : trimmed;
      setIsSubmitted(false);
      setValues((prev) => ({
        ...prev,
        question: trimmed,
        subject: prev.subject.trim() ? prev.subject : autoSubject,
      }));
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.question;
        delete next.subject;
        return next;
      });
      setTimeout(() => {
        fullNameInputRef.current?.focus();
      }, 150);
    };

    const win = window as Window & { __psPendingQuestion?: string };
    if (win.__psPendingQuestion) {
      applyPrefill(win.__psPendingQuestion);
      delete win.__psPendingQuestion;
    }

    const onPrefill = (event: Event) => {
      const detail = (event as CustomEvent<{ question?: string }>).detail;
      if (detail?.question) {
        applyPrefill(detail.question);
      } else {
        setTimeout(() => {
          fullNameInputRef.current?.focus();
        }, 150);
      }
    };

    window.addEventListener('ps:prefill-question', onPrefill);
    return () => window.removeEventListener('ps:prefill-question', onPrefill);
  }, []);

  const handleTurnstileToken = useCallback((token: string) => {
    setTurnstileToken(token);
  }, []);

  const updateField = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (serverError) setServerError(null);
  };

  const resetForNewQuestion = () => {
    setValues({
      fullName: '',
      email: '',
      contactNumber: '',
      deviceCategory: defaultCategory,
      makeAndModel: '',
      subject: '',
      question: '',
      website: '',
    });
    setFieldErrors({});
    setServerError(null);
    setIsSubmitted(false);
    startedAtRef.current = Date.now();
    idempotencyKeyRef.current = generateIdempotencyKey();
    setTurnstileResetSignal((c) => c + 1);
  };

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submittingLockRef.current || isSubmitting) return;

    setServerError(null);

    const payload = {
      ...values,
      turnstileToken,
      idempotencyKey: idempotencyKeyRef.current,
      startedAt: startedAtRef.current,
    };

    const parsed = askSurgeonSchema.safeParse(payload);
    if (!parsed.success) {
      setFieldErrors(extractFieldErrors(parsed.error));
      return;
    }

    if (turnstileSiteKey && !turnstileToken) {
      setServerError('Please complete the security verification check before sending your question.');
      return;
    }

    submittingLockRef.current = true;
    setIsSubmitting(true);
    setFieldErrors({});

    try {
      const response = await fetch('/api/ask-surgeon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });

      const body = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        accepted?: boolean;
        error?: string;
        fieldErrors?: Record<string, string>;
      };

      if (!response.ok || !body.ok || !body.accepted) {
        if (body.fieldErrors) {
          setFieldErrors(body.fieldErrors);
        }
        setServerError(
          body.error ||
            'We could not submit your question right now. Your details have been kept — please try again.'
        );
        setTurnstileResetSignal((c) => c + 1);
        return;
      }

      setIsSubmitted(true);
    } catch {
      setServerError(
        'A network error interrupted sending your question. Your typed details have been preserved — please check your connection and try again.'
      );
      setTurnstileResetSignal((c) => c + 1);
    } finally {
      setIsSubmitting(false);
      submittingLockRef.current = false;
    }
  };

  if (isSubmitted) {
    return (
      <div className="ps-form-card" role="status" aria-live="polite">
        <div
          style={{
            display: 'grid',
            gap: '1.15rem',
            textAlign: 'left',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#4ADE80' }}>
            <CircleCheck size={28} aria-hidden="true" />
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.78rem',
                fontWeight: 700,
                letterSpacing: '0.14em',
              }}
            >
              ENQUIRY ACCEPTED BY SERVER
            </span>
          </div>

          <h3 style={{ fontSize: '1.5rem', color: '#FFFFFF' }}>
            QUESTION SUCCESSFULLY SUBMITTED
          </h3>

          <p style={{ color: 'var(--text-inverse-muted)', fontSize: '1rem', lineHeight: 1.7 }}>
            Thank you for contacting Printer Surgeon. We have received your enquiry and will get
            back to you as soon as possible.
          </p>

          <div className="ps-alert ps-alert--info">
            <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
            <span>
              Your question was sent directly to Printer Surgeon. No email client or account was
              required.
            </span>
          </div>

          <div>
            <button type="button" onClick={resetForNewQuestion} className="btn btn--secondary">
              <RotateCcw size={16} aria-hidden="true" />
              <span>Ask Another Question</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form className="ps-form-card" onSubmit={handleSubmit} noValidate>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          paddingBottom: '1.1rem',
          marginBottom: '1.35rem',
          borderBottom: '1px solid rgba(86, 207, 255, 0.16)',
        }}
      >
        <div>
          <p
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.72rem',
              letterSpacing: '0.12em',
              color: 'var(--cyan-400)',
              textTransform: 'uppercase',
            }}
          >
            DIRECT DIAGNOSTIC ENQUIRY
          </p>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-inverse-muted)', marginTop: '0.2rem' }}>
            No account needed. Sent directly to Printer Surgeon.
          </p>
        </div>
      </div>

      {/* Honeypot trap for bots (visually & screen-reader hidden) */}
      <div className="ps-honeypot" aria-hidden="true">
        <label htmlFor={`${formId}-website`}>Website</label>
        <input
          id={`${formId}-website`}
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={values.website}
          onChange={(e) => updateField('website', e.target.value)}
        />
      </div>

      <div className="ps-form-grid ps-form-grid--2">
        <div className="ps-field">
          <label htmlFor={`${formId}-fullName`} className="ps-label">
            <span>
              Full name<span className="ps-label__req">*</span>
            </span>
          </label>
          <input
            ref={fullNameInputRef}
            id={`${formId}-fullName`}
            name="fullName"
            type="text"
            autoComplete="name"
            required
            maxLength={100}
            className="ps-input"
            placeholder="e.g. Johan van der Merwe"
            value={values.fullName}
            onChange={(e) => updateField('fullName', e.target.value)}
            aria-invalid={Boolean(fieldErrors.fullName)}
            aria-describedby={fieldErrors.fullName ? `${formId}-fullName-err` : undefined}
          />
          {fieldErrors.fullName && (
            <span id={`${formId}-fullName-err`} className="ps-field-error" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              {fieldErrors.fullName}
            </span>
          )}
        </div>

        <div className="ps-field">
          <label htmlFor={`${formId}-email`} className="ps-label">
            <span>
              Email address<span className="ps-label__req">*</span>
            </span>
          </label>
          <input
            id={`${formId}-email`}
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={160}
            className="ps-input"
            placeholder="you@example.co.za"
            value={values.email}
            onChange={(e) => updateField('email', e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? `${formId}-email-err` : undefined}
          />
          {fieldErrors.email && (
            <span id={`${formId}-email-err`} className="ps-field-error" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              {fieldErrors.email}
            </span>
          )}
        </div>

        <div className="ps-field">
          <label htmlFor={`${formId}-contactNumber`} className="ps-label">
            <span>Contact number</span>
            <span className="ps-label__opt">Optional</span>
          </label>
          <input
            id={`${formId}-contactNumber`}
            name="contactNumber"
            type="tel"
            autoComplete="tel"
            maxLength={30}
            className="ps-input"
            placeholder="e.g. 082 000 0000"
            value={values.contactNumber}
            onChange={(e) => updateField('contactNumber', e.target.value)}
            aria-invalid={Boolean(fieldErrors.contactNumber)}
            aria-describedby={fieldErrors.contactNumber ? `${formId}-phone-err` : undefined}
          />
          {fieldErrors.contactNumber && (
            <span id={`${formId}-phone-err`} className="ps-field-error" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              {fieldErrors.contactNumber}
            </span>
          )}
        </div>

        <div className="ps-field">
          <label htmlFor={`${formId}-deviceCategory`} className="ps-label">
            <span>
              Device category<span className="ps-label__req">*</span>
            </span>
          </label>
          <select
            id={`${formId}-deviceCategory`}
            name="deviceCategory"
            className="ps-select"
            required
            value={values.deviceCategory}
            onChange={(e) => updateField('deviceCategory', e.target.value as DeviceCategory)}
            aria-invalid={Boolean(fieldErrors.deviceCategory)}
          >
            {DEVICE_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          {fieldErrors.deviceCategory && (
            <span className="ps-field-error" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              {fieldErrors.deviceCategory}
            </span>
          )}
        </div>

        <div className="ps-field">
          <label htmlFor={`${formId}-makeAndModel`} className="ps-label">
            <span>Make and model</span>
            <span className="ps-label__opt">Optional</span>
          </label>
          <input
            id={`${formId}-makeAndModel`}
            name="makeAndModel"
            type="text"
            maxLength={120}
            className="ps-input"
            placeholder="e.g. HP LaserJet Pro MFP / Dell Latitude"
            value={values.makeAndModel}
            onChange={(e) => updateField('makeAndModel', e.target.value)}
            aria-invalid={Boolean(fieldErrors.makeAndModel)}
          />
          {fieldErrors.makeAndModel && (
            <span className="ps-field-error" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              {fieldErrors.makeAndModel}
            </span>
          )}
        </div>

        <div className="ps-field">
          <label htmlFor={`${formId}-subject`} className="ps-label">
            <span>
              Subject<span className="ps-label__req">*</span>
            </span>
          </label>
          <input
            id={`${formId}-subject`}
            name="subject"
            type="text"
            required
            maxLength={140}
            className="ps-input"
            placeholder="e.g. Paper jam on tray 2 / Error code"
            value={values.subject}
            onChange={(e) => updateField('subject', e.target.value)}
            aria-invalid={Boolean(fieldErrors.subject)}
            aria-describedby={fieldErrors.subject ? `${formId}-subject-err` : undefined}
          />
          {fieldErrors.subject && (
            <span id={`${formId}-subject-err`} className="ps-field-error" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              {fieldErrors.subject}
            </span>
          )}
        </div>

        <div className="ps-field ps-field--full">
          <label htmlFor={`${formId}-question`} className="ps-label">
            <span>
              Your question<span className="ps-label__req">*</span>
            </span>
            <span className="ps-label__opt">{values.question.length}/3000</span>
          </label>
          <textarea
            id={`${formId}-question`}
            name="question"
            required
            maxLength={3000}
            className="ps-textarea"
            placeholder="Tell us what symptoms you are seeing, any error codes shown, or what technical help you need..."
            value={values.question}
            onChange={(e) => updateField('question', e.target.value)}
            aria-invalid={Boolean(fieldErrors.question)}
            aria-describedby={fieldErrors.question ? `${formId}-question-err` : undefined}
          />
          {fieldErrors.question && (
            <span id={`${formId}-question-err`} className="ps-field-error" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              {fieldErrors.question}
            </span>
          )}
        </div>
      </div>

      <TurnstileWidget
        siteKey={turnstileSiteKey}
        onTokenChange={handleTurnstileToken}
        resetSignal={turnstileResetSignal}
      />

      {serverError && (
        <div className="ps-alert ps-alert--error" role="alert" style={{ marginTop: '1.15rem' }}>
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      <div
        style={{
          marginTop: '1.35rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
        }}
      >
        <p style={{ fontSize: '0.78rem', color: 'var(--text-inverse-subtle)', maxWidth: '40ch' }}>
          We collect only the details needed to respond to your enquiry. See our{' '}
          <a href="/privacy-policy" style={{ color: 'var(--cyan-300)', textDecoration: 'underline' }}>
            Privacy Policy
          </a>
          .
        </p>

        <button type="submit" className="btn btn--primary btn--lg" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 size={18} className="animate-spin" aria-hidden="true" />
              <span>Sending Question...</span>
            </>
          ) : (
            <>
              <Send size={17} aria-hidden="true" />
              <span>Send Question</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
