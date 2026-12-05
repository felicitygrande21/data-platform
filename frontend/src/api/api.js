// This file contains all API calls to the backend.
// Errors are handled in ONE place: the response interceptor below (task F2).
// API functions don't catch errors themselves; every failed call rejects with
// an Error whose .message is short and readable and whose .status is the HTTP
// status (or null when the server couldn't be reached).
import axios from 'axios'

// Create HTTP client with the base URL from VITE_ROOT_API
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_ROOT_API,
  headers: {
    'Content-Type': 'application/json'
  }
})

// ---------------------------------------------------------------------------
// Auth header helpers
// ---------------------------------------------------------------------------
export function setAuthHeader(token) {
  apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`
}

export function removeAuthHeader() {
  delete apiClient.defaults.headers.common['Authorization']
}

// ---------------------------------------------------------------------------
// Centralized error handling
// ---------------------------------------------------------------------------

// Turns any Axios error into one short message.
function toMessage(error) {
  // No response at all: backend is down, wrong URL, CORS blocked, or offline
  if (!error.response) return 'Unable to reach the server'

  const { status, data } = error.response

  // The backend sometimes sends plain text, e.g. res.send('Client not found')
  if (typeof data === 'string') {
    const text = data.trim()
    // Ignore HTML error pages (e.g. Express's default 404 page)
    if (text && !text.startsWith('<')) return text
  }

  // JSON bodies: { error }, { message }, or { errors: [{ msg }] }
  if (data && typeof data === 'object') {
    if (typeof data.error === 'string') return data.error
    if (typeof data.message === 'string') return data.message
    if (Array.isArray(data.errors) && data.errors[0]?.msg) return data.errors[0].msg
  }

  if (status === 401) return 'Your session has expired. Please log in again.'
  if (status === 403) return 'You do not have permission to do that.'
  if (status === 404) return 'Not found'
  return `Request failed (${status})`
}

// On a 401: clear the stored token, header and Pinia session, then go to /login.
// Store and router are imported lazily to avoid a circular import
// (router -> store -> api -> router).
async function handleUnauthorized() {
  localStorage.removeItem('authToken')
  removeAuthHeader()

  const [{ useLoggedInUserStore }, { default: router }] = await Promise.all([
    import('../store/loggedInUser'),
    import('../router')
  ])

  useLoggedInUserStore().$patch({ name: '', role: '', isLoggedIn: false })

  const current = router.currentRoute.value
  if (current.path !== '/login') {
    router.push({ path: '/login', query: { redirect: current.fullPath } })
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status ?? null
    const isLoginRequest = error.config?.url?.includes('/users/login')

    // A failed login is not an expired session, so don't redirect for it
    if (status === 401 && !isLoginRequest) {
      await handleUnauthorized()
    }

    const apiError = new Error(toMessage(error))
    apiError.status = status
    return Promise.reject(apiError)
  }
)

// ---------------------------------------------------------------------------
// Login / logout
// ---------------------------------------------------------------------------
export async function loginUser(username, password) {
  const response = await apiClient.post('/users/login', { username, password })
  const token = response.data.token
  localStorage.setItem('authToken', token)
  setAuthHeader(token)
  return token
}

export function logoutUser() {
  localStorage.removeItem('authToken')
  removeAuthHeader()
}

// ---------------------------------------------------------------------------
// Org
// ---------------------------------------------------------------------------
export async function getOrgName() {
  const response = await apiClient.get('/org')
  return response.data
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------

// GET all events for org
export const getEvents = async () => {
  const response = await apiClient.get('/events/')
  return response.data
}

// GET single event by ID
export const getEventById = async (id) => {
  const response = await apiClient.get(`/events/id/${id}`)
  return response.data
}

// GET events based on search query
export const searchEvents = async (query) => {
  const params = {}
  if (query.searchBy === 'name') {
    params.searchBy = 'name'
    params.name = query.name || ''
  } else if (query.searchBy === 'date') {
    params.searchBy = 'date'
    params.eventDate = query.eventDate || ''
  }
  const response = await apiClient.get('/events/search', { params })
  return response.data
}

// GET events a client is signed up for
export const getClientEvents = async (id) => {
  const response = await apiClient.get(`/events/client/${id}`)
  return response.data
}

// GET events a client is NOT signed up for
export const getNonClientEvents = async (id) => {
  const response = await apiClient.get(`/events/client/${id}/not-registered`)
  return response.data
}

// GET all attendees for an event
export const getEventAttendees = async (id) => {
  const response = await apiClient.get(`/events/attendees/${id}`)
  return response.data
}

// GET all events for a given service
export const getEventsByServiceId = async (id) => {
  const response = await apiClient.get(`/events/service/${id}`)
  return response.data
}

// POST new event
export const createEvent = async (eventData) => {
  const response = await apiClient.post('/events/', eventData)
  return response.data
}

// PUT update event
export const updateEvent = async (id, eventData) => {
  const response = await apiClient.put(`/events/update/${id}`, eventData)
  return response.data
}

// PUT add attendee to event
export const registerAttendee = async (eventId, clientId) => {
  const response = await apiClient.put('/events/register', {}, {
    params: { event: eventId, client: clientId }
  })
  // Backend returns { message: 'Registered' | 'Already registered' } (API-CONTRACT.MD)
  return response.data?.message ?? response.data
}

// PUT remove attendee from event
export const deregisterAttendee = async (eventId, clientId) => {
  const response = await apiClient.put('/events/deregister', {}, {
    params: { event: eventId, client: clientId }
  })
  // Backend returns { message: 'Deregistered' | 'Not registered' } (API-CONTRACT.MD)
  return response.data?.message ?? response.data
}

// DELETE event by ID
export const deleteEvent = async (id) => {
  const response = await apiClient.delete(`/events/${id}`)
  return response.data
}

// GET events from the last two months for the dashboard
export const getAttendance = async () => {
  const response = await apiClient.get('/events/attendance')
  return response.data
}

// ---------------------------------------------------------------------------
// Clients
// ---------------------------------------------------------------------------

// GET all clients for org
export const getClients = async () => {
  const response = await apiClient.get('/clients')
  return response.data
}

// GET single client by ID
export const getClientById = async (id) => {
  const response = await apiClient.get(`/clients/id/${id}`)
  return response.data
}

// GET clients based on search query
export const searchClients = async (query) => {
  const params = {}
  if (query.searchBy === 'name') {
    params.searchBy = 'name'
    params.firstName = query.firstName || ''
    params.lastName = query.lastName || ''
  } else if (query.searchBy === 'number') {
    params.searchBy = 'number'
    params.phoneNumber = query.phoneNumber || ''
  }
  const response = await apiClient.get('/clients/search', { params })
  return response.data
}

// POST new client
export const createClient = async (newClient) => {
  const response = await apiClient.post('/clients', newClient)
  return response.data
}

// PUT update client
export const updateClient = async (id, updatedClient) => {
  const response = await apiClient.put(`/clients/update/${id}`, updatedClient)
  return response.data
}

// DELETE client by ID
export const deleteClientbyId = async (id) => {
  const response = await apiClient.delete(`/clients/${id}`)
  return response.data
}

// GET client counts by zip code for the dashboard
export const getClientsByZipCode = async () => {
  const response = await apiClient.get('/clients/byzip')
  return response.data
}

// ---------------------------------------------------------------------------
// Services
// ---------------------------------------------------------------------------

// GET all services for org
export const getServices = async () => {
  const response = await apiClient.get('/services/')
  return response.data
}

// GET single service by ID
export const getServiceById = async (id) => {
  const response = await apiClient.get(`/services/id/${id}`)
  return response.data
}

// GET services based on search query
export const searchServices = async (query) => {
  const params = { searchBy: query.searchBy }
  if (query.searchBy === 'name') {
    params.name = query.name || ''
  } else if (query.searchBy === 'description') {
    params.description = query.description || ''
  }
  const response = await apiClient.get('/services/search', { params })
  return response.data
}

// POST new service
export const createService = async (newService) => {
  const response = await apiClient.post('/services', newService)
  return response.data
}

// PUT update service
export const updateService = async (id, updatedService) => {
  const response = await apiClient.put(`/services/update/${id}`, updatedService)
  return response.data
}

// DELETE service by ID
export const deleteService = async (id) => {
  const response = await apiClient.delete(`/services/${id}`)
  return response.data
}
