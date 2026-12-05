// D1: npm run db:init
// Sets up the database for this instance:
//   - the organization matching ORG_ID
//   - two demo users: admin/admin (editor) and user/user (viewer), bcrypt hashed
//   - sample clients, services, and events, plus one event registration
// Safe to run more than once: every write is an upsert keyed on a natural
// field, so nothing is duplicated and nothing is ever deleted.

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { orgs, users, clients, services, events } = require('../models/models');

// ---------------------------------------------------------------------------
// 1. Check configuration before touching the database
// ---------------------------------------------------------------------------
function checkConfig() {
  const problems = [];
  if (!process.env.MONGO_URL) problems.push('MONGO_URL is missing');
  if (!process.env.ORG_ID) problems.push('ORG_ID is missing');
  else if (!mongoose.Types.ObjectId.isValid(process.env.ORG_ID) || process.env.ORG_ID.length !== 24)
    problems.push('ORG_ID must be a 24-character hex ObjectId');
  if (!process.env.JWT_SECRET) problems.push('JWT_SECRET is missing');

  if (problems.length) {
    console.error('db:init stopped. Fix backend/.env first:');
    problems.forEach((p) => console.error(`  - ${p}`));
    process.exit(1);
  }
}

// ---------------------------------------------------------------------------
// 2. Sample data
// ---------------------------------------------------------------------------
const ORG_NAME = 'Community Health Center';

const DEMO_USERS = [
  { username: 'admin', password: 'admin', role: 'editor' },
  { username: 'user', password: 'user', role: 'viewer' }
];

const SAMPLE_SERVICES = [
  { name: 'Family Support', description: 'Help connecting families with local resources', status: 'Active' },
  { name: 'Adult Education', description: 'GED prep and literacy classes', status: 'Active' },
  { name: 'Youth Services Program', description: 'After-school tutoring and mentoring', status: 'Active' },
  { name: 'Early Childhood Education', description: 'School readiness for ages 3 to 5', status: 'Active' },
  { name: 'Health Screenings', description: 'Blood pressure and glucose checks', status: 'Active' },
  { name: 'Food Pantry', description: 'Weekly grocery distribution', status: 'Inactive' }
];

const FIRST = ['Maria', 'James', 'Linh', 'Carlos', 'Aisha', 'David', 'Sofia', 'Michael', 'Priya', 'Jose',
  'Emily', 'Kevin', 'Fatima', 'Daniel', 'Grace', 'Luis', 'Hannah', 'Omar'];
const LAST = ['Garcia', 'Johnson', 'Nguyen', 'Martinez', 'Khan', 'Smith', 'Lopez', 'Brown', 'Patel', 'Hernandez',
  'Davis', 'Tran', 'Ali', 'Wilson', 'Kim', 'Rodriguez', 'Moore', 'Hassan'];
const ZIPS = ['77002', '77004', '77023', '77036', '77074', '77081'];

const SAMPLE_CLIENTS = FIRST.map((first, i) => ({
  firstName: first,
  lastName: LAST[i],
  email: `${first.toLowerCase()}.${LAST[i].toLowerCase()}@example.com`,
  phoneNumber: { primary: `713555${String(1000 + i).slice(-4)}` },
  address: {
    line1: `${100 + i * 7} Main St`,
    city: 'Houston',
    county: 'Harris',
    zip: ZIPS[i % ZIPS.length]
  }
}));

// Event dates are relative to today so the dashboard's "past two months"
// chart always has data, and some events are still upcoming.
function daysFromToday(n) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + n);
  return d;
}

const EVENT_NAMES = ['Health Fair', 'Back to School Drive', 'Family Resource Night', 'Flu Shot Clinic',
  'Nutrition Workshop', 'Job Readiness Session', 'Senior Wellness Day', 'Parenting Class',
  'Community Cleanup', 'Diabetes Awareness Talk', 'Youth Mentoring Kickoff', 'GED Info Session',
  'Food Distribution', 'Mental Health First Aid', 'Holiday Toy Drive'];

const SAMPLE_EVENTS = EVENT_NAMES.map((name, i) => ({
  name,
  date: daysFromToday(-50 + i * 6),
  description: `${name} hosted by ${ORG_NAME}`,
  address: { line1: '2500 Community Way', city: 'Houston', county: 'Harris', zip: ZIPS[i % ZIPS.length] },
  serviceNames: [SAMPLE_SERVICES[i % SAMPLE_SERVICES.length].name]
}));

// ---------------------------------------------------------------------------
// 3. Seed
// ---------------------------------------------------------------------------
async function main() {
  checkConfig();
  const orgId = new mongoose.Types.ObjectId(process.env.ORG_ID);

  mongoose.set('strictQuery', false);
  try {
    await mongoose.connect(process.env.MONGO_URL);
  } catch (err) {
    console.error('db:init could not connect to MongoDB:', err.message);
    console.error('Check MONGO_URL, the database user password, and Atlas Network Access.');
    process.exit(1);
  }
  console.log('Connected to MongoDB');

  // Org
  await orgs.updateOne({ _id: orgId }, { $set: { name: ORG_NAME } }, { upsert: true });
  console.log(`Org ready: ${ORG_NAME} (${orgId})`);

  // Users: passwords and roles are reset to the demo values on every run
  for (const u of DEMO_USERS) {
    const hash = await bcrypt.hash(u.password, 10);
    await users.updateOne(
      { username: u.username, org: orgId },
      {
        $set: { password: hash, role: u.role },
        $setOnInsert: { _id: new mongoose.Types.ObjectId() }
      },
      { upsert: true }
    );
    console.log(`User ready: ${u.username} (${u.role})`);
  }

  // Services
  const serviceIds = {};
  for (const s of SAMPLE_SERVICES) {
    const doc = await services.findOneAndUpdate(
      { name: s.name, org: orgId },
      { $setOnInsert: { ...s, org: orgId } },
      { upsert: true, new: true }
    );
    serviceIds[s.name] = doc._id;
  }
  console.log(`Services ready: ${SAMPLE_SERVICES.length}`);

  // Clients (keyed on email within the org)
  const clientDocs = [];
  for (const c of SAMPLE_CLIENTS) {
    const doc = await clients.findOneAndUpdate(
      { email: c.email, orgs: orgId },
      { $setOnInsert: { ...c, orgs: [orgId] } },
      { upsert: true, new: true }
    );
    clientDocs.push(doc);
  }
  console.log(`Clients ready: ${clientDocs.length}`);

  // Events
  const eventDocs = [];
  for (const e of SAMPLE_EVENTS) {
    const { serviceNames, ...fields } = e;
    const doc = await events.findOneAndUpdate(
      { name: e.name, org: orgId },
      {
        $setOnInsert: {
          ...fields,
          org: orgId,
          services: serviceNames.map((n) => serviceIds[n]),
          attendees: []
        }
      },
      { upsert: true, new: true }
    );
    eventDocs.push(doc);
  }
  console.log(`Events ready: ${eventDocs.length}`);

  // One registration: first client attends the first event ($addToSet = no duplicates)
  await events.updateOne({ _id: eventDocs[0]._id }, { $addToSet: { attendees: clientDocs[0]._id } });
  console.log(`Registration ready: ${clientDocs[0].firstName} ${clientDocs[0].lastName} -> ${eventDocs[0].name}`);

  // Indexes declared in the models
  await Promise.all([orgs, users, clients, services, events].map((m) => m.syncIndexes()));

  console.log('\ndb:init complete. Log in with admin/admin (editor) or user/user (viewer).');
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('db:init failed:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});