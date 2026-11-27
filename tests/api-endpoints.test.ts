import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetRateLimitStoreForTests } from '@/lib/security/rateLimit';
import { resetIdempotencyStoreForTests } from '@/lib/security/idempotency';

const sendMock = vi.fn();

vi.mock('resend', () => ({
  Resend: class {
    emails = {
      send: sendMock,
    };
  },
}));

import { POST as askSurgeonPost } from '@/pages/api/ask-surgeon';
import { POST as bookRepairPost } from '@/pages/api/book-repair';

function makeJsonRequest(body: unknown, ip = '203.0.113.10') {
  return new Request('http://localhost:4321/api/test', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-forwarded-for': ip,
    },
    body: JSON.stringify(body),
  });
}

describe('API Endpoints (/api/ask-surgeon & /api/book-repair)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitStoreForTests();
    resetIdempotencyStoreForTests();
    process.env.EMAIL_DELIVERY_MODE = 'live';
    process.env.RESEND_API_KEY = 're_test_key';
    process.env.RESEND_FROM_EMAIL = 'Printer Surgeon <enquiries@printersurgeon.co.za>';
    process.env.BUSINESS_RECIPIENT_EMAIL = 'info@printersurgeon.co.za';
    delete process.env.TURNSTILE_SECRET_KEY;
  });

  it('sends business notification with Reply-To and customer receipt on valid Ask the Surgeon submit', async () => {
    sendMock
      .mockResolvedValueOnce({ data: { id: 'msg_biz_1' }, error: null })
      .mockResolvedValueOnce({ data: { id: 'msg_cust_1' }, error: null });

    const req = makeJsonRequest({
      fullName: 'Annelize Pretorius',
      email: 'annelize@example.co.za',
      contactNumber: '082 111 2222',
      deviceCategory: 'Printer',
      makeAndModel: 'Canon PIXMA G3411',
      subject: 'Streaks on colour prints',
      question: 'Our printer leaves faint horizontal lines across every colour print.',
      idempotencyKey: 'ask-unique-key-001',
      startedAt: Date.now() - 4000,
    });

    const response = await askSurgeonPost({ request: req } as never);
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.accepted).toBe(true);
    expect(sendMock).toHaveBeenCalledTimes(2);

    const [bizCall, custCall] = sendMock.mock.calls;
    expect(bizCall[0].from).toBe('Printer Surgeon <enquiries@printersurgeon.co.za>');
    expect(bizCall[0].to).toEqual(['info@printersurgeon.co.za']);
    expect(bizCall[0].replyTo).toBe('annelize@example.co.za');
    expect(bizCall[0].subject).toBe(
      'New Website Enquiry | Annelize Pretorius | Streaks on colour prints'
    );

    expect(custCall[0].to).toEqual(['annelize@example.co.za']);
    expect(custCall[0].from).toBe('Printer Surgeon <enquiries@printersurgeon.co.za>');
  });

  it('prevents duplicate submissions with the same idempotencyKey', async () => {
    sendMock
      .mockResolvedValueOnce({ data: { id: 'msg_biz_2' }, error: null })
      .mockResolvedValueOnce({ data: { id: 'msg_cust_2' }, error: null });

    const payload = {
      fullName: 'David Naidoo',
      email: 'david@example.co.za',
      deviceCategory: 'IT support',
      subject: 'Network printer setup',
      question: 'We need help sharing our laser printer across four office laptops.',
      idempotencyKey: 'dup-key-99999',
      startedAt: Date.now() - 5000,
    };

    const first = await askSurgeonPost({ request: makeJsonRequest(payload) } as never);
    expect(first.status).toBe(200);

    const second = await askSurgeonPost({ request: makeJsonRequest(payload) } as never);
    expect(second.status).toBe(409);
    expect(sendMock).toHaveBeenCalledTimes(2);
  });

  it('returns 502 and releases lock when email provider rejects delivery', async () => {
    sendMock.mockResolvedValueOnce({ data: null, error: { message: 'Domain not verified' } });

    const payload = {
      customerName: 'Sipho Dlamini',
      contactNumber: '084 333 4444',
      email: 'sipho@example.co.za',
      deviceCategory: 'Laptop',
      makeAndModel: 'Lenovo ThinkPad T14',
      faultDescription: 'Laptop shuts down unexpectedly after ten minutes of use.',
      idempotencyKey: 'retryable-key-01',
      startedAt: Date.now() - 5000,
    };

    const failed = await bookRepairPost({ request: makeJsonRequest(payload) } as never);
    expect(failed.status).toBe(502);

    // Retry with same key succeeds after lock was released on failure
    sendMock
      .mockResolvedValueOnce({ data: { id: 'msg_biz_retry' }, error: null })
      .mockResolvedValueOnce({ data: { id: 'msg_cust_retry' }, error: null });

    const retried = await bookRepairPost({ request: makeJsonRequest(payload) } as never);
    expect(retried.status).toBe(200);
  });

  it('returns 400 with fieldErrors on invalid input', async () => {
    const res = await bookRepairPost({
      request: makeJsonRequest({
        customerName: '',
        contactNumber: '',
        email: 'bad',
        deviceCategory: 'Printer',
        makeAndModel: '',
        faultDescription: 'too short',
      }),
    } as never);
    const json = await res.json();
    expect(res.status).toBe(400);
    expect(json.ok).toBe(false);
    expect(json.fieldErrors).toHaveProperty('customerName');
    expect(json.fieldErrors).toHaveProperty('email');
    expect(sendMock).not.toHaveBeenCalled();
  });
});
