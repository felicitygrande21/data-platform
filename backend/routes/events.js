// This file contains API endpoints for interacting with the "events" collection in the MongoDB database
const express = require("express");
const router = express.Router();
const mongoose = require("mongoose"); // NEW

// Middleware for authorization. For API calls that require authorization, this middleware checks if the header of API calls have a valid security token. If no security token or invalid security token, then the API call is not made.
const authMiddleWare = require("../auth/authMiddleWare");
const { requireRole, withOrg, pick, escapeRegex } = authMiddleWare; // NEW

// importing data model schemas
const { events, clients } = require("../models/models");

// NEW: the only fields a request may set on an event (never org or attendees)
const EVENT_FIELDS = ["name", "services", "date", "address", "description"];

// API endpoint to get all events for org
router.get("/", authMiddleWare, (req, res, next) => {
  events
    .find(withOrg({}, req), (error, data) => { // CHANGED
      if (error) {
        return next(error);
      } else {
        return res.json(data);
      }
    })
    // sort by date descending
    .sort({ date: -1 });
});

// GET event attendance for the past two months for dashboard
// (moved up and now requires login)
router.get("/attendance", authMiddleWare, (req, res, next) => { // CHANGED
  const twoMonthsAgo = new Date();
  twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - 2);
  events
    .find(withOrg({ date: { $gte: twoMonthsAgo } }, req), (error, data) => { // CHANGED
      if (error) {
        return next(error);
      } else {
        res.json(data);
      }
    })
    .sort({ date: 1 });
});

// API endpoint to GET single event by ID
router.get("/id/:id", authMiddleWare, (req, res, next) => {
  events.findOne(withOrg({ _id: req.params.id }, req), (error, data) => { // CHANGED
    if (error) {
      return next(error);
    } else if (!data) {
      res.status(400).send("Event not found");
    } else {
      res.json(data);
    }
  });
});

// API endpoint to GET events based on search query
// Ex: '...?name=Food&searchBy=name'
router.get("/search/", authMiddleWare, (req, res, next) => {
  const dbQuery = withOrg({}, req); // CHANGED
  switch (req.query.searchBy) {
    case "name":
      dbQuery.name = { $regex: escapeRegex(req.query.name || ""), $options: "i" }; // CHANGED (escapes user input)
      break;
    case "date":
      dbQuery.date = req.query.eventDate;
      break;
    default:
      return res.status(400).send("invalid searchBy");
  }
  events.find(dbQuery, (error, data) => {
    if (error) {
      return next(error);
    } else {
      res.json(data);
    }
  });
});

// API endpoint to GET events for which a client is signed up
router.get("/client/:id", authMiddleWare, (req, res, next) => {
  events.find(withOrg({ attendees: req.params.id }, req), (error, data) => { // CHANGED
    if (error) {
      return next(error);
    } else {
      res.json(data);
    }
  });
});

// API endpoint to GET events for which a client is not signed up
router.get(
  "/client/:id/not-registered",
  authMiddleWare,
  async (req, res, next) => {
    try {
      const eventsNotRegistered = await events.find(
        withOrg({ attendees: { $nin: [req.params.id] } }, req) // CHANGED
      );
      res.json(eventsNotRegistered);
    } catch (error) {
      next(error);
    }
  }
);

// API endpoint to GET attendee details for an event
router.get("/attendees/:id", authMiddleWare, (req, res, next) => {
  events.findOne(withOrg({ _id: req.params.id }, req), (error, event) => { // CHANGED
    if (error) {
      return next(error);
    } else {
      if (!event)
        res.status(400).send("Event not found")
      else {
        const attendeeIds = event.attendees.map((attendee) =>
          attendee.toString()
        );
        clients.find(withOrg({ _id: { $in: attendeeIds } }, req, "orgs"), (error, clients) => { // CHANGED
          if (error) {
            return next(error);
          } else {
            res.json(clients);
          }
        });
      }
    };
  });
});

// API endpoint to GET all events for a given service
router.get("/service/:id", authMiddleWare, async (req, res, next) => {
  try {
    const eventsWithService = await events
      .find(withOrg({ services: { $in: [req.params.id] } }, req)) // CHANGED
      .select({ _id: 1, name: 1, date: 1, address: { line1: 1 } })
      .lean();
    res.json(eventsWithService);
  } catch (error) {
    next(error);
  }
});

// API endpoint to POST new event
router.post("/", authMiddleWare, requireRole("editor"), (req, res, next) => { // CHANGED
  const newEvent = pick(req.body, EVENT_FIELDS); // CHANGED
  newEvent.org = req.user.orgId; // CHANGED
  events.create(newEvent, (error, data) => {
    if (error) {
      return next(error);
    } else {
      res.status(200).send("New event created successfully");
    }
  });
});

// API endpoint to PUT -> update event
router.put("/update/:id", authMiddleWare, requireRole("editor"), (req, res, next) => { // CHANGED
  events.findOneAndUpdate(
    withOrg({ _id: req.params.id }, req), // CHANGED
    { $set: pick(req.body, EVENT_FIELDS) }, // CHANGED (never org or attendees)
    (error, data) => {
      if (error) {
        return next(error);
      } else {
        res.status(200).send("Event updated successfully");
      }
    }
  );
});

// NEW: finds the event and the client; both must be in the user's org, otherwise null
async function loadEventAndClient(req) {
  const { event: eventId, client: clientId } = req.query;
  if (!mongoose.isValidObjectId(eventId) || !mongoose.isValidObjectId(clientId)) {
    return [null, null];
  }
  return Promise.all([
    events.findOne(withOrg({ _id: eventId }, req)),
    clients.findOne(withOrg({ _id: clientId }, req, "orgs")),
  ]);
}

// API endpoint to PUT -> add attendee to event
router.put("/register", authMiddleWare, requireRole("editor"), async (req, res, next) => { // CHANGED (rewritten)
  try {
    const [event, client] = await loadEventAndClient(req);
    if (!event || !client) {
      return res.status(404).json({ message: "Event or client not found" });
    }

    // only matches if the client is not already an attendee
    const updated = await events.findOneAndUpdate(
      withOrg({ _id: event._id, attendees: { $ne: client._id } }, req),
      { $addToSet: { attendees: client._id } }
    );
    if (!updated) return res.status(200).json({ message: "Already registered" });

    res.status(200).send("Client added to event");
  } catch (error) {
    next(error);
  }
});

// API endpoint to PUT -> remove attendee from event
router.put("/deregister", authMiddleWare, requireRole("editor"), async (req, res, next) => { // CHANGED (rewritten)
  try {
    const [event, client] = await loadEventAndClient(req);
    if (!event || !client) {
      return res.status(404).json({ message: "Event or client not found" });
    }

    // only matches if the client is currently an attendee
    const updated = await events.findOneAndUpdate(
      withOrg({ _id: event._id, attendees: client._id }, req),
      { $pull: { attendees: client._id } }
    );
    if (!updated) return res.status(200).json({ message: "Not registered" });

    res.status(200).send("Client deregistered with event");
  } catch (error) {
    next(error);
  }
});

// API endpoint to hard DELETE event by ID
router.delete("/:id", authMiddleWare, requireRole("editor"), (req, res, next) => { // CHANGED
  events.findOne(withOrg({ _id: req.params.id }, req), (error, data) => { // CHANGED
    if (error) {
      return next(error);
    } else if (!data) {
      res.status(400).send("Event not found");
    } else {
      // only delete event if no clients are signed up
      if (data.attendees.length === 0) {
        events.findOneAndDelete(
          withOrg({ _id: req.params.id }, req), // CHANGED
          (error, data) => {
            if (error) {
              return next(error);
            } else if (!data) {
              res.status(400).send("Event not found");
            } else {
              res.status(200).send("Event deleted successfully");
            }
          }
        );
      } else {
        res.status(400).send("Event has attendees and can't be deleted.");
      }
    }
  });
});

module.exports = router;
