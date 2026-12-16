// Unit tests for the authenticate / authorize middleware.
const jwt = require('jsonwebtoken');
const { authenticate, authorize } = require('../../src/middleware/auth');

// A tiny fake "res" object that remembers the status and body.
function fakeResponse() {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
}

describe('authenticate', () => {
  test('no Authorization header -> 401', () => {
    const req = { headers: {} };
    const res = fakeResponse();
    const next = jest.fn();

    authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test('token signed with another secret -> 401', () => {
    const token = jwt.sign({ id: 1, role: 'ADMIN' }, 'some-other-secret');
    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = fakeResponse();
    const next = jest.fn();

    authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
  });

  test('valid token -> sets req.user and calls next()', () => {
    const token = jwt.sign({ id: 3, role: 'DOCTOR' }, process.env.JWT_SECRET);
    const req = { headers: { authorization: `Bearer ${token}` } };
    const next = jest.fn();

    authenticate(req, fakeResponse(), next);

    expect(req.user).toEqual({ id: 3, role: 'DOCTOR' });
    expect(next).toHaveBeenCalled();
  });
});

describe('authorize', () => {
  test('wrong role -> 403', () => {
    const req = { user: { id: 1, role: 'PATIENT' } };
    const res = fakeResponse();
    const next = jest.fn();

    authorize('ADMIN')(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  test('allowed role -> next()', () => {
    const next = jest.fn();
    authorize('ADMIN', 'PATIENT')({ user: { id: 1, role: 'PATIENT' } }, fakeResponse(), next);
    expect(next).toHaveBeenCalled();
  });
});
