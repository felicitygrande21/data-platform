// This file stores all the API endpoints for making calls to the "clients" collection in the MongoDB database

// Import functionalities
const express = require('express');
const router = express.Router();
const mongoose = require('mongoose'); // NEW

// Middleware for authorization. For API calls that require authorization, this middleware checks if the header of API calls have a valid security token. If no security token or invalid security token, then the API call is not made.
const authMiddleWare = require('../auth/authMiddleWare');
const { requireRole, withOrg, pick, escapeRegex } = authMiddleWare; // NEW

// importing data model schemas
const { clients, events } = require('../models/models');

// NEW: the only fields a request may set on a client (never orgs)
const CLIENT_FIELDS = ['firstName', 'middleName', 'lastName', 'email', 'phoneNumber', 'address'];
// NEW: the org field name on the clients model
const ORG = 'orgs';

// API Endpoint to Get all clients
router.get('/', authMiddleWare, async (req, res) => {
  try {
    const cli = await clients.find(withOrg({}, req, ORG)); // CHANGED
    res.json(cli);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// API endpoint to GET single client by ID
router.get('/id/:id', authMiddleWare, (req, res, next) => {
  clients.findOne(withOrg({ _id: req.params.id }, req, ORG), (error, data) => { // CHANGED
    if (error) {
      return next(error);
    } else if (!data) {
      res.status(400).send('Client not found');
    } else {
      res.json(data);
    }
  });
});

// API endpoint to GET entries based on search query
// Ex: '...?firstName=Bob&lastName=&searchBy=name'
router.get('/search', authMiddleWare, (req, res, next) => {
  const dbQuery = withOrg({}, req, ORG); // CHANGED
  let queryArray = [];
  let regexOptions = 'i';

  switch (req.query.searchBy) {
    case "name":
      if (req.query.firstName) {
        const firstNameRegex = new RegExp(
          `.*${escapeRegex(req.query.firstName)}.*`, // CHANGED (escapes user input)
          regexOptions
        );
        queryArray.push({ firstName: { $regex: firstNameRegex } });
      }
      if (req.query.lastName) {
        const lastNameRegex = new RegExp(
          `.*${escapeRegex(req.query.lastName)}.*`, // CHANGED
          regexOptions
        );
        queryArray.push({ lastName: { $regex: lastNameRegex } });
      }
      break;
    case "number":
      if (req.query.phoneNumber) {
        const phoneNumberRegex = new RegExp(
          `.*${escapeRegex(req.query.phoneNumber)}.*`, // CHANGED
          regexOptions
        );
        queryArray.push({
          "phoneNumber.primary": { $regex: phoneNumberRegex },
        });
      }
      break;
    default:
      return res.status(400).send("invalid searchBy");
  }

  if (queryArray.length) dbQuery["$and"] = queryArray; // CHANGED (an empty $and makes Mongo error)
  clients.find(dbQuery, (error, data) => {
    if (error) {
      return next(error);
    } else {
      res.json(data);
    }
  });
});

// POST create new client
router.post('/', authMiddleWare, requireRole('editor'), (req, res, next) => { // CHANGED
  const newClient = pick(req.body, CLIENT_FIELDS); // CHANGED
  newClient.orgs = [req.user.orgId]; // CHANGED
  clients.create(newClient, (error, data) => {
    if (error) {
      return next(error);
    } else {
      res.status(200).send("New client created successfully");
    }
  });
});

// API endpoint to PUT update client
router.put("/update/:id", authMiddleWare, requireRole('editor'), (req, res, next) => { // CHANGED
  clients.findOneAndUpdate( // CHANGED
    withOrg({ _id: req.params.id }, req, ORG),
    { $set: pick(req.body, CLIENT_FIELDS) },
    (error, data) => {
      if (error) {
        return next(error);
      } else {
        if (!data)
          res.status(400).send("Client not found.")
        else
          res.status(201).send("Client updated successfully");
      }
    }
  );
});

// API endpoint to hard delete client by ID, can be only be done if client is not signed up for events
router.delete("/:id", authMiddleWare, requireRole('editor'), (req, res, next) => { // CHANGED
  clients.findOne(withOrg({ _id: req.params.id }, req, ORG), (error, data) => { // CHANGED
    if (error) {
      return next(error);
    } else if (!data) {
      res.status(400).send("Client not found");
    } else {
      events.find(withOrg({ attendees: req.params.id }, req), (error, data) => { // CHANGED
        if (error) {
          return next(error);
        } else {
          // only delete client if not signed up for any event
          if (data.length === 0)
            clients.findOneAndDelete(withOrg({ _id: req.params.id }, req, ORG), (error, data) => { // CHANGED
              if (error) {
                return next(error);
              } else if (!data) {
                res.status(400).send('Client not found');
              } else {
                res.status(200).send("Client deleted successfully");
              }
            });
          else 
            res.status(406).send("Client is signed up for events and can't be deleted.");
        }
      });
    }
  });
});

// GET clients by zip code for dashboard
router.get('/byzip', authMiddleWare, (req, res, next) => { // CHANGED (added authMiddleWare)
  clients.aggregate(
    [
      {
        $match: {
          orgs: new mongoose.Types.ObjectId(req.user.orgId), // NEW (aggregate doesn't cast ids)
          "address.zip": { $exists: true, $ne: "" }
        }
      },
      {
        $group: {
          _id: "$address.zip",
          count: { $sum: 1 }
        }
      }
    ],
    (error, data) => {
      if (error) {
        return next(error);
      } else {
        return res.json(data);
      }
    }
  );
});

module.exports = router;