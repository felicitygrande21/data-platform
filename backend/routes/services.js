// This file contains API endpoints for interacting with the "services" collection of the MongoDB database
const express = require('express');
const router = express.Router();

// import services schema
const { services, events } = require('../models/models');

// Middleware for authorization. For API calls that require authorization, this middleware checks if the header of API calls have a valid security token. If no security token or invalid security token, then the API call is not made.
const authMiddleWare = require('../auth/authMiddleWare');
const { requireRole, withOrg, pick, escapeRegex } = authMiddleWare; // NEW

// NEW: the only fields a request may set on a service (never org)
const SERVICE_FIELDS = ['name', 'description', 'status'];

// API endpoint to all services for org
router.get('/', authMiddleWare, (req, res, next) => {
  services
    .find(withOrg({}, req), (error, data) => { // CHANGED
      if (error) {
        return next(error);
      } else {
        res.json(data);
      }
    })
    .sort({ updatedAt: -1 });
});

// API endpoint to GET single service by ID
router.get('/id/:id', authMiddleWare, (req, res, next) => {
  services.findOne(withOrg({ _id: req.params.id }, req), (error, data) => { // CHANGED
    if (error) {
      return next(error);
    } else if (!data) {
      res.status(400).send('Service not found');
    } else {
      res.json(data);
    }
  });
});

// API endpoint to GET entries based on search query
router.get('/search', authMiddleWare, (req, res, next) => {
  const dbQuery = withOrg({}, req); // CHANGED
  switch (req.query.searchBy) {
    case 'name':
      dbQuery.name = { $regex: escapeRegex(req.query.name || ''), $options: "i" }; // CHANGED (escapes user input)
      break;
    case 'description':
      dbQuery.description = {
        $regex: escapeRegex(req.query.description || ''), // CHANGED
        $options: "i",
      };
      break;
    default:
      return res.status(400).send('invalid searchBy');
  }
  services.find(dbQuery, (error, data) => {
    if (error) {
      return next(error);
    } else {
      res.json(data);
    }
  });
});

// API endpoint to POST new service
router.post('/', authMiddleWare, requireRole('editor'), (req, res, next) => { // CHANGED
  const newService = pick(req.body, SERVICE_FIELDS); // CHANGED
  newService.org = req.user.orgId; // CHANGED (a single id, matching the schema)
  services.create(newService, (error, data) => {
    if (error) {
      return next(error);
    } else {
      return res.status(200).send('New service created successfully');
    }
  });
});

// API endpoint to PUT -> update service
router.put('/update/:id', authMiddleWare, requireRole('editor'), (req, res, next) => { // CHANGED
  services.findOneAndUpdate( // CHANGED
    withOrg({ _id: req.params.id }, req),
    { $set: pick(req.body, SERVICE_FIELDS) }, // never org
    (error, data) => {
      if (error) {
        return next(error);
      } else {
        if (!data)
          res.status(400).send("Service not found.")
        else
          res.status(201).send('Service updated successfully');
      }
    }
  );
});

// API endpoint to hard DELETE service by ID
router.delete('/:id', authMiddleWare, requireRole('editor'), async (req, res, next) => { // CHANGED
  try { // NEW (sends errors to the error handler instead of crashing)
    // only delete service if no events are using that service
    const serviceEvents = await events.find(withOrg({ services: req.params.id }, req)); // CHANGED

    if (serviceEvents.length !== 0) {
      res
          .status(400)
          .send('Service can not be deleted since it is being used by events.');
      return;
    }
  } catch (error) {
    return next(error);
  }

  services.findOne(withOrg({ _id: req.params.id }, req), (error, data) => { // CHANGED
    if (error) {
      return next(error);
    } else if (!data) {
      res.status(400).send('Service not found');
    } else {
      services.findOneAndDelete(
        withOrg({ _id: req.params.id }, req), // CHANGED
        (error, data) => {
          if (error) {
            return next(error);
          } else if (!data) {
            res.status(400).send('Service not found');
          } else {
            res.status(200).send('Service deleted successfully');
          }
        }
      );
    }
  });
});

module.exports = router;

