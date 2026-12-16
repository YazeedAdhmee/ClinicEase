-- Runs once, when the PostgreSQL container starts with an empty volume.
-- Creates a second database used only by the integration tests.
CREATE DATABASE clinicease_test;
