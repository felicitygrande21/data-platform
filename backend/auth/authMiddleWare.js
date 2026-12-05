// Authroization middleware. It is used to check if API calls have a valid authorization token. This is to protect API endpoints against unauthorized calls.

// import Node.js module for verifying JWTs (JSON Web Tokens)
const jwt = require('jsonwebtoken');

// 401 unless the request has a valid token that includes an orgId
const requireAuth = function (req, res, next) {
  // Read the header of API calls called "Authorization", then split the token from that header
  const token =
    req.header('Authorization') && req.header('Authorization').split(' ')[1];

  // if there is no "Authorization" header, or no token in that header, then authorization is denied and no API call is made
  if (!token) {
    return res.status(401).json({ message: 'No token, authorization denied' });
  }

  // if there is an "Authorization" header and the token is valid, then the token will be verified and decoded to contain the user's information, such as their username, role and orgId. The API call will then proceed.
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // tokens issued before orgId was added are rejected, so those users log in again
    if (!decoded.orgId) throw new Error('token has no orgId');
    req.user = decoded;
    next();
    // if the token is not valid, then the API call will not be made.
  } catch (err) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};

// 403 unless the logged-in user has exactly this role. Use after requireAuth.
const requireRole = (role) => (req, res, next) => {
  if (!req.user || req.user.role !== role) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  next();
};

// Adds the caller's org to a query filter.
// field = the org field name on the model: 'org' (default), or 'orgs' for clients
const withOrg = (filter, req, field = 'org') => ({
  ...filter,
  [field]: req.user.orgId,
});

// Copies only the allowed keys from an object (used so updates can't touch org or attendees)
const pick = (obj, keys) =>
  Object.fromEntries(
    keys.filter((k) => obj && k in obj).map((k) => [k, obj[k]])
  );

// Escapes user input before it goes into a regex
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// The default export is still the auth middleware, so existing
// `const authMiddleWare = require('../auth/authMiddleWare')` lines keep working.
module.exports = requireAuth;
module.exports.requireAuth = requireAuth;
module.exports.requireRole = requireRole;
module.exports.withOrg = withOrg;
module.exports.pick = pick;
module.exports.escapeRegex = escapeRegex;
