// Unit tests for registration. The repository is replaced by a mock,
// so no database is needed.
jest.mock('../../src/repositories/userRepository', () => ({
  findByEmail: jest.fn(),
  create: jest.fn(),
}));

const bcrypt = require('bcryptjs');
const userRepository = require('../../src/repositories/userRepository');
const authService = require('../../src/services/authService');

beforeEach(() => {
  jest.clearAllMocks();
});

describe('authService.register', () => {
  test('creates a PATIENT with a hashed password and no hash in the result', async () => {
    userRepository.findByEmail.mockResolvedValue(null);
    userRepository.create.mockImplementation(async (data) => ({ id: 1, ...data }));

    const user = await authService.register({
      fullName: ' Ali Saleh ',
      email: 'Ali@Example.com',
      phone: '0790000000',
      password: 'secret123',
    });

    const saved = userRepository.create.mock.calls[0][0];
    expect(saved.role).toBe('PATIENT');
    expect(saved.email).toBe('ali@example.com');
    expect(saved.fullName).toBe('Ali Saleh');
    expect(saved.passwordHash).not.toBe('secret123');
    expect(await bcrypt.compare('secret123', saved.passwordHash)).toBe(true);
    expect(user).toEqual({ id: 1, fullName: 'Ali Saleh', email: 'ali@example.com', phone: '0790000000', role: 'PATIENT' });
  });

  test('rejects an email that is already registered with 409 (BR-11)', async () => {
    userRepository.findByEmail.mockResolvedValue({ id: 5, email: 'ali@example.com' });

    await expect(
      authService.register({ fullName: 'Ali', email: 'ali@example.com', password: 'secret123' }),
    ).rejects.toMatchObject({ status: 409 });
    expect(userRepository.create).not.toHaveBeenCalled();
  });
});
