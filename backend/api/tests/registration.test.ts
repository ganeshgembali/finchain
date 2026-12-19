import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { PASSWORD, registrationBody, testApp, validProfile } from './helpers.js';

const register = (app: ReturnType<typeof testApp>, body: object) => request(app).post('/api/v1/auth/register').send(body);

describe('registration with role profiles', () => {
  it('registers a borrower with mobile, DOB, consents and business profile', async () => {
    const app = testApp();
    const body = registrationBody('BORROWER', {
      name: 'Aarav Kumar',
      mobile: '+91 98765-43210',
      dateOfBirth: '1999-04-21',
      consents: { privacyNotice: true, identityVerification: true },
      pan: 'ABCDE1234F',
      udyamRegistrationNumber: 'udyam-ap-00-0000001',
      addressLine1: '12 Main Road',
      postalCode: '521101',
    });
    const res = await register(app, body);
    expect(res.status).toBe(201);
    expect(res.body.data.user).toMatchObject({ name: 'Aarav Kumar', mobile: '9876543210', role: 'BORROWER' });
    expect(res.body.data.profile).toMatchObject({ ...validProfile, panMasked: 'XXXXXX234F', udyamRegistrationNumber: 'UDYAM-AP-00-0000001', postalCode: '521101' });
    expect(res.body.data.accessToken).toEqual(expect.any(String)); // existing auto-login behaviour preserved

    const user = app.repositories.users.rows.get(res.body.data.user.id)!;
    expect(user.dateOfBirth).toBe('1999-04-21');
    expect(user.consents).toMatchObject({ privacyNotice: true, identityVerification: true });
    expect(user.consents!.recordedAt).toBeInstanceOf(Date);
    expect(app.repositories.borrowerProfiles.rows.get(user.id)!.pan).toBe('ABCDE1234F');
  });

  it('registers a lender with an institution profile', async () => {
    const app = testApp();
    const res = await register(app, registrationBody('LENDER', { institutionName: 'Sample Finance' }));
    expect(res.status).toBe(201);
    expect(res.body.data.profile).toMatchObject({ institutionName: 'Sample Finance', userId: res.body.data.user.id });
    expect(app.repositories.lenderProfiles.rows.size).toBe(1);
  });

  it('hashes the password and never returns it', async () => {
    const app = testApp();
    const res = await register(app, registrationBody('BORROWER'));
    const text = JSON.stringify(res.body);
    expect(text).not.toContain(PASSWORD);
    expect(text).not.toMatch(/passwordHash|argon2/);
    expect(app.repositories.users.rows.get(res.body.data.user.id)!.passwordHash).toMatch(/^\$argon2id\$/);
  });

  it('ignores OTP verification tokens: not stored, not returned, no verified flag set', async () => {
    const app = testApp();
    const res = await register(app, registrationBody('BORROWER', {
      emailVerificationToken: 'email-token-SECRET-123',
      mobileVerificationToken: 'mobile-token-SECRET-456',
      mobile: '9876500000',
    }));
    expect(res.status).toBe(201);
    const stored = JSON.stringify([...app.repositories.users.rows.values(), ...app.repositories.borrowerProfiles.rows.values()]);
    for (const text of [JSON.stringify(res.body), stored]) {
      expect(text).not.toContain('SECRET');
      expect(text).not.toMatch(/emailVerified|mobileVerified|VerificationToken/);
    }
  });

  it.each([
    ['ADMIN', { role: 'ADMIN' }],
    ['AUDITOR', { role: 'AUDITOR' }],
    ['lowercase role', { role: 'borrower' }],
    ['missing role', { role: undefined }],
  ])('rejects role: %s', async (_n, override) => {
    const app = testApp();
    const res = await register(app, { ...registrationBody('BORROWER'), ...override });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(app.repositories.users.rows.size).toBe(0);
  });

  it.each([
    ['borrower without financials', registrationBody('BORROWER', { monthlyRevenue: undefined })],
    ['borrower without business name', registrationBody('BORROWER', { businessName: undefined })],
    ['lender without institution', registrationBody('LENDER', { institutionName: undefined })],
    ['lender with borrower fields', registrationBody('LENDER', { monthlyRevenue: 1 })],
    ['non-finite revenue', registrationBody('BORROWER', { monthlyRevenue: 'Infinity' })],
    ['bad mobile', registrationBody('BORROWER', { mobile: '12345' })],
    ['future DOB', registrationBody('BORROWER', { dateOfBirth: '2999-01-01' })],
    ['mass assignment: status', registrationBody('BORROWER', { status: 'DISABLED' })],
    ['mass assignment: repaymentHistoryScore', registrationBody('BORROWER', { repaymentHistoryScore: 100 })],
    ['mass assignment: emailVerified', registrationBody('BORROWER', { emailVerified: true })],
  ])('rejects invalid payload: %s', async (_n, body) => {
    const app = testApp();
    const res = await register(app, body);
    expect(res.status).toBe(400);
    expect(app.repositories.users.rows.size).toBe(0);
  });

  it('rejects duplicate email (409 EMAIL_TAKEN) and duplicate mobile (409 MOBILE_TAKEN)', async () => {
    const app = testApp();
    expect((await register(app, registrationBody('BORROWER', { email: 'dup@example.test', mobile: '9876543210' }))).status).toBe(201);
    const email = await register(app, registrationBody('LENDER', { email: 'DUP@example.test' }));
    expect(email.status).toBe(409);
    expect(email.body.error.code).toBe('EMAIL_TAKEN');
    const mobile = await register(app, registrationBody('BORROWER', { mobile: '+919876543210' }));
    expect(mobile.status).toBe(409);
    expect(mobile.body.error.code).toBe('MOBILE_TAKEN');
    expect(app.repositories.users.rows.size).toBe(1);
  });

  it('removes the user again if the profile cannot be saved (no half-registered account)', async () => {
    const app = testApp();
    app.repositories.borrowerProfiles.failNextCreate = true;
    const body = registrationBody('BORROWER');
    const res = await register(app, body);
    expect(res.status).toBe(500);
    expect(app.repositories.users.rows.size).toBe(0);
    expect((await register(app, body)).status).toBe(201); // the email is free again
  });

  it('login still works with the registered password', async () => {
    const app = testApp();
    const body = registrationBody('BORROWER');
    await register(app, body);
    const res = await request(app).post('/api/v1/auth/login').send({ email: body.email, password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.data.user.role).toBe('BORROWER');
  });
});
