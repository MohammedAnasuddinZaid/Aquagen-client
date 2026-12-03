// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ContactForm } from '../../src/components/ContactForm.tsx';
import { submitContactEnquiry } from '../../src/services/contactService.ts';

function fillValidForm() {
  fireEvent.change(screen.getByLabelText(/Full Name/i), {
    target: { value: 'Elena Rostova' },
  });
  fireEvent.change(screen.getByLabelText(/Business Email/i), {
    target: { value: 'elena@cooling-tech.example.com' },
  });
  fireEvent.change(screen.getByLabelText(/^Company/i), {
    target: { value: 'CryoLoop Systems' },
  });
  fireEvent.change(screen.getByLabelText(/Enquiry Type/i), {
    target: { value: 'Technology Innovator / Solution Provider' },
  });
  fireEvent.change(screen.getByLabelText(/Message/i), {
    target: { value: 'Seeking commercial origination across UAE and US Southwest corridors.' },
  });
}

describe('ContactForm & contactService', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('validates required fields and invalid email client-side without calling fetch', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    render(<ContactForm />);

    fireEvent.change(screen.getByLabelText(/Business Email/i), {
      target: { value: 'invalid-email' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Submit Enquiry/i }));

    expect(await screen.findByText(/Full name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Enter a valid business email address/i)).toBeInTheDocument();
    expect(screen.getByText(/Company name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Please select an enquiry type/i)).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('shows submitting state and confirmed notification when backend returns emailDeliveryStatus=sent', async () => {
    let resolveFetch: ((value: Response) => void) | undefined;
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        })
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<ContactForm />);
    fillValidForm();

    fireEvent.click(screen.getByRole('button', { name: /Submit Enquiry/i }));

    const submittingBtn = screen.getByRole('button', { name: /Submitting Enquiry/i });
    expect(submittingBtn).toBeDisabled();

    resolveFetch?.(
      new Response(
        JSON.stringify({
          success: true,
          persisted: true,
          emailDeliveryStatus: 'sent',
          reference: 'AQG-20261203-AB12CD',
          message: 'Your enquiry has been received and our advisory team has been notified.',
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } }
      )
    );

    expect(
      await screen.findByText(/Enquiry Submitted & Advisory Team Notified/i)
    ).toBeInTheDocument();
    expect(screen.getByText('AQG-20261203-AB12CD')).toBeInTheDocument();
  });

  it('truthfully displays unconfigured email notice and never falsely claims delivery', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            success: true,
            persisted: true,
            emailDeliveryStatus: 'unconfigured',
            reference: 'AQG-20261203-EF3456',
            message:
              'Your enquiry has been recorded, however outbound email notification is not configured on this server yet.',
          }),
          { status: 202, headers: { 'Content-Type': 'application/json' } }
        )
      )
    );

    render(<ContactForm />);
    fillValidForm();
    fireEvent.click(screen.getByRole('button', { name: /Submit Enquiry/i }));

    expect(await screen.findByText(/Enquiry Recorded — Direct Email Available/i)).toBeInTheDocument();
    expect(screen.getByText(/not configured/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /aquagen\.ventures@gmail\.com/i })).toBeInTheDocument();
  });

  it('displays server validation errors and preserves entered values', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            success: false,
            message: 'Please check the submitted information.',
            errors: { email: 'Domain validation failed on server.' },
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        )
      )
    );

    render(<ContactForm />);
    fillValidForm();
    fireEvent.click(screen.getByRole('button', { name: /Submit Enquiry/i }));

    expect(await screen.findByText('Domain validation failed on server.')).toBeInTheDocument();
    expect(screen.getByLabelText(/Full Name/i)).toHaveValue('Elena Rostova');
  });

  it('never fakes success on network failure and preserves form values for retry', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Failed to fetch')));

    render(<ContactForm />);
    fillValidForm();
    fireEvent.click(screen.getByRole('button', { name: /Submit Enquiry/i }));

    expect(await screen.findByText(/Enquiry Could Not Be Submitted/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Full Name/i)).toHaveValue('Elena Rostova');
    expect(screen.getByRole('link', { name: /aquagen\.ventures@gmail\.com/i })).toBeInTheDocument();
  });

  it('respects configured VITE_API_BASE_URL when submitting enquiries', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.aquagen.example.com/');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          persisted: true,
          emailDeliveryStatus: 'sent',
          reference: 'AQG-20261203-999999',
          message: 'Received',
        }),
        { status: 201 }
      )
    );

    await submitContactEnquiry(
      {
        fullName: 'Test User',
        email: 'test@example.com',
        company: 'Test Infra',
        role: '',
        enquiryType: 'Strategic Partner',
        region: 'APAC',
        message: 'Testing custom base URL routing for Aquagen API.',
      },
      { fetchFn: fetchMock }
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        'https://api.aquagen.example.com/api/contact',
        expect.objectContaining({ method: 'POST' })
      );
    });
  });

  it('forwards attached configuredScope technicalContext when submitting an enquiry', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          persisted: true,
          emailDeliveryStatus: 'sent',
          reference: 'AQG-20261203-CC4455',
          message: 'Received',
        }),
        { status: 201 }
      )
    );
    vi.stubGlobal('fetch', fetchMock);

    render(
      <ContactForm
        preselectedEnquiryType="Data Center Operator / Builder"
        preselectedRegion="Middle East / GCC"
        configuredScope={{
          technicalContext: 'Target Rack Density: 95 kW/rack | Zero-WUE',
          suggestedMessage: 'Evaluating 95 kW/rack liquid cooling architecture in Middle East / GCC.',
          nonce: 1,
        }}
      />
    );

    expect(screen.getByText(/Attached Configured Scope/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Full Name/i), {
      target: { value: 'Tariq Al-Mansoor' },
    });
    fireEvent.change(screen.getByLabelText(/Business Email/i), {
      target: { value: 'tariq@gulf-dc.example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^Company/i), {
      target: { value: 'Crescent Cloud Infra' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Submit Enquiry/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    const requestInit = fetchMock.mock.calls[0][1] as RequestInit;
    const sentBody = JSON.parse(String(requestInit.body)) as Record<string, string>;
    expect(sentBody.technicalContext).toBe('Target Rack Density: 95 kW/rack | Zero-WUE');
    expect(sentBody.region).toBe('Middle East / GCC');
  });
});

import { ContactSection } from '../../src/components/ContactSection.tsx';

describe('ContactSection Reference Status Tracker', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('switches to Check Reference Status tab and displays verified backend enquiry status', async () => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            success: true,
            enquiry: {
              reference: 'AQG-20261203-AB12CD',
              enquiryType: 'Data Center Operator / Builder',
              region: 'North America',
              processingStatus: 'qualified',
              emailDeliveryStatus: 'sent',
              attemptCount: 1,
              submittedAt: '2026-12-03T18:00:00.000Z',
              updatedAt: '2026-12-03T18:10:00.000Z',
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
    );

    render(<ContactSection preselectedEnquiryType="" />);

    fireEvent.click(screen.getByRole('tab', { name: /Check Reference Status/i }));

    fireEvent.change(screen.getByLabelText(/Reference ID/i), {
      target: { value: 'AQG-20261203-AB12CD' },
    });
    fireEvent.change(screen.getByLabelText(/Business Email/i), {
      target: { value: 'jordan@meridian.example.com' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Verify Enquiry Status/i }));

    expect(await screen.findByText(/Enquiry Verified/i)).toBeInTheDocument();
    expect(screen.getByText(/Commercial Alignment Qualified/i)).toBeInTheDocument();
  });
});
