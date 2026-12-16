// Runs before every unit test file: a fake secret so JWT code can work.
process.env.JWT_SECRET = 'unit-test-secret';
