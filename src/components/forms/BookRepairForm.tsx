import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  CircleCheck,
  ClipboardPlus,
  Info,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import {
  bookRepairSchema,
  DEVICE_CATEGORIES,
  extractFieldErrors,
  type DeviceCategory,
} from '@/lib/validation/enquirySchemas';
import TurnstileWidget from '@/components/forms/TurnstileWidget';

interface BookRepairFormProps {
  turnstileSiteKey?: string;
}

interface RepairFormState {
  customerName: string;
  contactNumber: string;
  email: string;
  deviceCategory: DeviceCategory;
  makeAndModel: string;
  faultDescription: string;
  website: string;
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `psr-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export default function BookRepairForm({ turnstileSiteKey = '' }: BookRepairFormProps) {
  const formId = useId();
  const [values, setValues] = useState<RepairFormState>({
    customerName: '',
    contactNumber: '',
    email: '',
    deviceCategory: 'Printer',
    makeAndModel: '',
    faultDescription: '',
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

  // Support deep links from Services page e.g. /book-a-repair?category=Laptop
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const cat = params.get('category');
    if (cat && (DEVICE_CATEGORIES as readonly string[]).includes(cat)) {
      setValues((prev) => ({ ...prev, deviceCategory: cat as DeviceCategory }));
    }
  }, []);

  const handleTurnstileToken = useCallback((token: string) => {
    setTurnstileToken(token);
  }, []);

  const updateField = <K extends keyof RepairFormState>(field: K, value: RepairFormState[K]) => {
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

  const resetForm = () => {
    setValues({
      customerName: '',
      contactNumber: '',
      email: '',
      deviceCategory: 'Printer',
      makeAndModel: '',
      faultDescription: '',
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

    const parsed = bookRepairSchema.safeParse(payload);
    if (!parsed.success) {
      setFieldErrors(extractFieldErrors(parsed.error));
      return;
    }

    if (turnstileSiteKey && !turnstileToken) {
      setServerError('Please complete the security verification check before submitting.');
      return;
    }

    submittingLockRef.current = true;
    setIsSubmitting(true);
    setFieldErrors({});

    try {
      const response = await fetch('/api/book-repair', {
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
            'We could not submit your repair enquiry right now. Your details are still saved below — please retry.'
        );
        setTurnstileResetSignal((c) => c + 1);
        return;
      }

      setIsSubmitted(true);
    } catch {
      setServerError(
        'A network error prevented submitting your repair enquiry. Your information has been preserved — please try again.'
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
        <div style={{ display: 'grid', gap: '1.1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', color: '#4ADE80' }}>
            <CircleCheck size={28} aria-hidden="true" />
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.76rem',
                fontWeight: 700,
                letterSpacing: '0.14em',
              }}
            >
              ADMISSION ENQUIRY RECEIVED
            </span>
          </div>

          <h2 style={{ fontSize: '1.5rem', color: '#FFFFFF' }}>
            REPAIR ENQUIRY SUCCESSFULLY SUBMITTED
          </h2>

          <p style={{ color: 'var(--text-inverse-muted)', lineHeight: 1.7 }}>
            Thank you for contacting Printer Surgeon. We have received your device and fault
            details and will get back to you as soon as possible.
          </p>

          <div className="ps-alert ps-alert--info">
            <Info size={18} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
            <span>
              <strong>Reminder:</strong> Submitting this repair enquiry does not automatically
              confirm an appointment or workshop booking.
            </span>
          </div>

          <div>
            <button type="button" onClick={resetForm} className="btn btn--secondary">
              <RotateCcw size={16} aria-hidden="true" />
              <span>Submit Another Device Enquiry</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form className="ps-form-card" onSubmit={handleSubmit} noValidate>
      {/* Compact Workshop OS-inspired admission header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          paddingBottom: '1.15rem',
          marginBottom: '1.25rem',
          borderBottom: '1px solid rgba(86, 207, 255, 0.18)',
        }}
      >
        <div>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.72rem',
              letterSpacing: '0.12em',
              color: 'var(--cyan-400)',
              textTransform: 'uppercase',
            }}
          >
            STAGE 01 // PRE-ADMISSION ENQUIRY
          </span>
          <h2 style={{ fontSize: '1.35rem', color: '#FFFFFF', marginTop: '0.3rem' }}>
            Device Intake Details
          </h2>
        </div>

        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.68rem',
            letterSpacing: '0.1em',
            padding: '0.3rem 0.6rem',
            borderRadius: '6px',
            border: '1px solid rgba(233, 30, 99, 0.45)',
            background: 'rgba(233, 30, 99, 0.14)',
            color: '#FF9BBD',
          }}
        >
          ENQUIRY ONLY · NOT AUTO-BOOKED
        </span>
      </div>

      {/* Clear disclaimer required by Section 11 */}
      <div className="ps-alert ps-alert--info" style={{ marginBottom: '1.35rem' }}>
        <Info size={18} style={{ flexShrink: 0, marginTop: '2px', color: 'var(--cyan-400)' }} aria-hidden="true" />
        <span>
          Submitting this form sends your repair details directly to Printer Surgeon so we can
          review and follow up. <strong>It does not automatically confirm an appointment or repair booking.</strong>
        </span>
      </div>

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
          <label htmlFor={`${formId}-customerName`} className="ps-label">
            <span>
              Customer name<span className="ps-label__req">*</span>
            </span>
          </label>
          <input
            id={`${formId}-customerName`}
            name="customerName"
            type="text"
            autoComplete="name"
            required
            maxLength={100}
            className="ps-input"
            placeholder="Your full name"
            value={values.customerName}
            onChange={(e) => updateField('customerName', e.target.value)}
            aria-invalid={Boolean(fieldErrors.customerName)}
          />
          {fieldErrors.customerName && (
            <span className="ps-field-error" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              {fieldErrors.customerName}
            </span>
          )}
        </div>

        <div className="ps-field">
          <label htmlFor={`${formId}-contactNumber`} className="ps-label">
            <span>
              Contact number<span className="ps-label__req">*</span>
            </span>
          </label>
          <input
            id={`${formId}-contactNumber`}
            name="contactNumber"
            type="tel"
            autoComplete="tel"
            required
            maxLength={30}
            className="ps-input"
            placeholder="e.g. 082 000 0000"
            value={values.contactNumber}
            onChange={(e) => updateField('contactNumber', e.target.value)}
            aria-invalid={Boolean(fieldErrors.contactNumber)}
          />
          {fieldErrors.contactNumber && (
            <span className="ps-field-error" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              {fieldErrors.contactNumber}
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
          />
          {fieldErrors.email && (
            <span className="ps-field-error" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              {fieldErrors.email}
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
            required
            className="ps-select"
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

        <div className="ps-field ps-field--full">
          <label htmlFor={`${formId}-makeAndModel`} className="ps-label">
            <span>
              Make and model<span className="ps-label__req">*</span>
            </span>
          </label>
          <input
            id={`${formId}-makeAndModel`}
            name="makeAndModel"
            type="text"
            required
            maxLength={120}
            className="ps-input"
            placeholder="e.g. Epson EcoTank L3250, Brother MFC-L2710DW, HP ProBook 450"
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

        <div className="ps-field ps-field--full">
          <label htmlFor={`${formId}-faultDescription`} className="ps-label">
            <span>
              Brief fault description<span className="ps-label__req">*</span>
            </span>
            <span className="ps-label__opt">{values.faultDescription.length}/3000</span>
          </label>
          <textarea
            id={`${formId}-faultDescription`}
            name="faultDescription"
            required
            maxLength={3000}
            className="ps-textarea"
            placeholder="Describe the issue, any error messages displayed, noises, or print-quality symptoms..."
            value={values.faultDescription}
            onChange={(e) => updateField('faultDescription', e.target.value)}
            aria-invalid={Boolean(fieldErrors.faultDescription)}
          />
          {fieldErrors.faultDescription && (
            <span className="ps-field-error" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              {fieldErrors.faultDescription}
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
        <p style={{ fontSize: '0.78rem', color: 'var(--text-inverse-subtle)', maxWidth: '42ch' }}>
          Your details are handled in line with our{' '}
          <a href="/privacy-policy" style={{ color: 'var(--cyan-300)', textDecoration: 'underline' }}>
            Privacy Policy
          </a>
          .
        </p>

        <button type="submit" className="btn btn--primary btn--lg" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 size={18} className="animate-spin" aria-hidden="true" />
              <span>Submitting Enquiry...</span>
            </>
          ) : (
            <>
              <ClipboardPlus size={18} aria-hidden="true" />
              <span>Submit Repair Enquiry</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
