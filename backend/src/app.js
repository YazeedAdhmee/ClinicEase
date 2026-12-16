// Builds the Express application (middleware + routes) without starting it.
// Keeping this separate from server.js lets tests import the app
// and send requests to it without opening a real network port.
const express = require('express');
const authRoutes = require('./routes/authRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const doctorScheduleRoutes = require('./routes/doctorScheduleRoutes');
const adminDoctorRoutes = require('./routes/adminDoctorRoutes');
const adminServiceRoutes = require('./routes/adminServiceRoutes');
const adminAppointmentRoutes = require('./routes/adminAppointmentRoutes');
const adminReportRoutes = require('./routes/adminReportRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Parse JSON request bodies into req.body.
app.use(express.json());

// Health check: a simple way to confirm the API is running.
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/doctor', doctorScheduleRoutes);
app.use('/api/admin/doctors', adminDoctorRoutes);
app.use('/api/admin/services', adminServiceRoutes);
app.use('/api/admin/appointments', adminAppointmentRoutes);
app.use('/api/admin/reports', adminReportRoutes);

// Any route not matched above returns 404 in our standard error format.
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Must be the last middleware: it handles errors from everything above.
app.use(errorHandler);

module.exports = app;
