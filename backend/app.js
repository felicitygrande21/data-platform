// This is the main file for the backend

// import functionalities
const express = require('express');
const mongoose = require('mongoose');
const morgan = require('morgan');

const cors = require('cors');
// allow using a .env file
require('dotenv').config(); //require the dotenv

// fail fast if required settings are missing (CORS_ORIGIN must be set or CORS isn't limited)
['JWT_SECRET', 'CORS_ORIGIN', 'MONGO_URL'].forEach((key) => {
  if (!process.env[key]) throw new Error(`Missing required env var ${key}`);
});

// creates a new instance of express application
const app = express();

// add cors header to the server (only the configured frontend origin is allowed)
app.use(
  cors({
    origin: process.env.CORS_ORIGIN
  })
);

// suppress mongoose warning to prepare for new version
mongoose.set('strictQuery', false);

// sets up mongoose for the mongoDB connection
mongoose
  .connect(process.env.MONGO_URL)
  .then(() => {
    console.log('Database connection Success!');
  })
  .catch((err) => {
    console.error('Mongo Connection Error', err);
  });

// declare port number for the api
const PORT = process.env.PORT || 3000;

// setup and access request body
app.use(express.json());
app.use(morgan('dev'));

// B2: public health check (no login). Reports whether the database is connected.
app.get('/health', (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.status(dbConnected ? 200 : 503).json({
    status: dbConnected ? 'ok' : 'error',
    db: dbConnected ? 'connected' : 'disconnected'
  });
});

// setup middle ware for routes
app.use('/clients', require('./routes/clients'));
app.use('/events', require('./routes/events'));
app.use('/org', require('./routes/org'));
app.use('/services', require('./routes/services'));
app.use('/users', require('./routes/users'));

// B2: unknown routes return JSON 404 instead of Express's HTML page
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// B2: central error handler. Every error leaves the API as { error: "message" }.
// 400 for bad input, 404 for not found, 500 for anything unexpected.
// Stack traces and raw Mongo errors are never sent to the client.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  let status = err.statusCode || err.status || 500;
  let message = err.message;

  if (err.name === 'ValidationError') {
    // Mongoose schema validation failed, e.g. a required field is missing
    status = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
  } else if (err.name === 'CastError') {
    // Malformed id, e.g. /clients/id/abc
    status = 400;
    message = `Invalid ${err.path}`;
  } else if (err.type === 'entity.parse.failed') {
    // Request body is not valid JSON
    status = 400;
    message = 'Invalid JSON in request body';
  }

  if (status >= 500) {
    // Log the details on the server only, never the whole req object
    console.error(`${req.method} ${req.originalUrl}:`, err.message);
    message = 'Internal server error';
  }

  res.status(status).json({ error: message });
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});