# API Contract

Shared by frontend mocks and the real backend. If either side changes a request or response shape, update this file first.

---

## Authentication

### POST /users/login

Request Body:

{
  "username": "string",
  "password": "string"
}

Responses:

{
  "token": "<jwt>"
}

Status: 200 OK

{
  "error": "Invalid username or password"
}

Status: 400 Bad Request

Notes:

- Use the same error message for an unknown username and an incorrect password.
- JWT payload fields:

{
  "name": "string",
  "role": "editor",
  "orgId": "string",
  "exp": 1234567890
}

Where:

- role is either "editor" or "viewer"
- orgId identifies the user's organization
- exp is seconds since Unix epoch

All endpoints except:

- POST /users/login
- GET /health

require:

Authorization: Bearer <token>

---

## Status Codes

- 400: Validation error
- 401: Missing, invalid, or expired token
- 403: Viewer attempts POST, PUT, or DELETE
- 404: Resource not found or belongs to another organization
- 500: Server error

---

## Error Response Format

All errors must use:

{
  "error": "readable message"
}

Requirements:

- No stack traces
- No database internals
- No MongoDB error details

---

## Event Registration

### PUT /events/register?event=<eventId>&client=<clientId>

Editor only.

Responses:

{
  "message": "Registered"
}

Status: 200 OK

{
  "message": "Already registered"
}

Status: 200 OK

{
  "error": "..."
}

Status: 404 Not Found

Notes:

- Duplicate registrations do not create duplicates.
- Event and client must belong to the same organization as the authenticated user.

---

## Event Deregistration

### PUT /events/deregister?event=<eventId>&client=<clientId>

Editor only.

Responses:

{
  "message": "Deregistered"
}

Status: 200 OK

{
  "message": "Not registered"
}

Status: 200 OK

{
  "error": "..."
}

Status: 404 Not Found

Notes:

- Deregistering an unregistered client is not an error.
- Event and client must belong to the same organization as the authenticated user.

---

## Health Check

### GET /health

No authentication required.

Response:

{
  "status": "ok",
  "db": "connected"
}

Status: 200 OK
