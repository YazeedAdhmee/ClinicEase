// Unit tests for login: password check and JWT creation (repository mocked).
jest.mock('../../src/repositories/userRepository', () => ({
  findByEmail: jest.fn(),
  findById: jest.fn(),
}));

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userRepository = require('../../src/repositories/userRepository');
const authService = require('../../src/services/authService');

async function fakeUser(overrides = {}) {
  return {
    id: 7,
    fullName: 'Test Patient',
    email: 'patient@test.com',
    phone: null,
    role: 'PATIENT',
    isActive: true,
    passwordHash: await bcrypt.hash('Patient123!', 4),
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('authService.login', () => {
  test('returns a token with the user id and role, valid for 24 hours', async () => {
    userRepository.findByEmail.mockResolvedValue(await fakeUser());

    const result = await authService.login({ email: 'patient@test.com', password: 'Patient123!' });

    const payload = jwt.verify(result.token, process.env.JWT_SECRET);
    expect(payload.id).toBe(7);
    expect(payload.role).toBe('PATIENT');
    expect(payload.exp - payload.iat).toBe(24 * 60 * 60);
    expect(result.user.passwordHash).toBeUndefined();
  });

  test('wrong password -> 401', async () => {
    userRepository.findByEmail.mockResolvedValue(await fakeUser());
    await expect(
      authService.login({ email: 'patient@test.com', password: 'wrong-password' }),
    ).rejects.toMatchObject({ status: 401 });
  });

  test('unknown email -> 401 (same message as wrong password)', async () => {
    userRepository.findByEmail.mockResolvedValue(null);
    await expect(
      authService.login({ email: 'nobody@test.com', password: 'x' }),
    ).rejects.toMatchObject({ status: 401, message: 'Invalid email or password' });
  });

  test('deactivated account -> 403', async () => {
    userRepository.findByEmail.mockResolvedValue(await fakeUser({ isActive: false }));
    await expect(
      authService.login({ email: 'patient@test.com', password: 'Patient123!' }),
    ).rejects.toMatchObject({ status: 403 });
  });
});
