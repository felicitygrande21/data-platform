<!-- This view displays a list of events. Users can search for events, and click on an event to be redirected to another component to view that event's details -->
<template>
  <main>
    <div>
      <!--Header-->
      <h1 class="font-bold text-4xl text-red-700 tracking-widest text-center mt-10">
        List of Events
      </h1>
    </div>
    <div class="px-10 pt-20">
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
        <h2 class="text-2xl font-bold">Search Event By</h2>
        <!-- Displays Event Name or Event Date selection -->
        <div class="flex flex-col">
          <label for="event-search-by" class="sr-only">Search events by</label>
          <select id="event-search-by"
            class="rounded-md border-gray-300 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
            v-model="searchBy">
            <option value="Event Name">Event Name</option>
            <option value="Event Date">Event Date</option>
          </select>
        </div>
        <!--Displays event name search field-->
        <div class="flex flex-col" v-if="searchBy === 'Event Name'">
          <label class="block">
            <span class="sr-only">Event name</span>
            <input type="text"
              class="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
              v-model="name" @keyup.enter="handleSubmitForm" placeholder="Enter event name" />
          </label>
        </div>
        <!-- Displays event date search field -->
        <div class="flex flex-col" v-if="searchBy === 'Event Date'">
          <label class="block">
            <span class="sr-only">Event date</span>
            <input
              class="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
              type="date" v-model="eventDate" @keyup.enter="handleSubmitForm" />
          </label>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
        <div></div>
        <div></div>
        <!--Clear Search button-->
        <div class="mt-5 grid-cols-2">
          <button class="mr-10 border border-red-700 bg-white text-red-700 rounded" @click="clearSearch" type="button">
            Clear Search
          </button>
          <!--Search Event button-->
          <button class="bg-red-700 text-white rounded" @click="handleSubmitForm" type="button">
            Search Event
          </button>
        </div>
      </div>
    </div>

    <hr class="mt-10 mb-10" />
    <!-- Display Found Data -->
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
      <div class="ml-10">
        <h2 class="text-2xl font-bold">List of Events</h2>
        <h3 class="italic">Click table row to view event details</h3>
      </div>
      <div class="flex flex-col col-span-2">
        <!-- Loading state -->
        <p v-if="loading" class="p-4 text-gray-600 italic" role="status">
          Loading events…
        </p>

        <!-- Error state with retry -->
        <div v-else-if="error" class="p-4 rounded border border-red-300 bg-red-50 text-red-800" role="alert">
          <p class="font-semibold">Couldn't load events: {{ error }}</p>
          <button class="mt-2 bg-red-700 text-white rounded" type="button" @click="execute()">
            Retry
          </button>
        </div>

        <!-- Empty state -->
        <p v-else-if="!events || events.length === 0" class="p-4 text-gray-600">
          {{ query ? 'No events match your search.' : 'No events have been created yet.' }}
        </p>

        <!-- F3: Reusable DataTable component for event list -->
        <DataTable
          v-else
          :columns="columns"
          :rows="events ?? []"
          @row-click="row => openEvent(row._id)"
        />
      </div>
    </div>
  </main>
</template>

<script setup>
// Migrated from Options API to Composition API (<script setup>):
// - data() fields (events, searchBy, name, eventDate, hoverId) -> ref()
// - mounted() -> onMounted()
// - methods (loadData, handleSubmitForm) -> plain functions (clearSearch, handleSubmitForm)
// - this.$router -> useRouter()
// - events/loading/error now come from the shared useApi() composable (F2)
// - formatDate() moved to the shared utils/formatDate.js
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getEvents, searchEvents } from '../api/api'
import { useApi } from '../composables/useApi'
import { formatDate } from '../utils/formatDate'
import DataTable from '../components/DataTable.vue'

const router = useRouter()
//F3: Columns for the DataTable component
const columns = [
  {
    label: 'Event Name',
    field: 'name'
  },
  {
    label: 'Event Date',
    field: 'data',
    render: (value) => formatDate(value)
  },
  {
    label: 'Event Address',
    field: 'address',
    render: (value, row) => row.address?.line1 ?? ''
  }
]
// Search form fields
const searchBy = ref(null)
const name = ref(null)
const eventDate = ref(null)

// The active search. null means "show all events".
// Retry re-runs whatever query is active, so a failed search retries the search.
const query = ref(null)

const { data: events, loading, error, execute } = useApi(() =>
  query.value ? searchEvents(query.value) : getEvents()
)

onMounted(() => execute())

// Clear the search form and reload all events
function clearSearch() {
  searchBy.value = null
  name.value = null
  eventDate.value = null
  query.value = null
  execute()
}

// Run a search by name or date
function handleSubmitForm() {
  if (searchBy.value === 'Event Name' && name.value) {
    query.value = { searchBy: 'name', name: name.value }
  } else if (searchBy.value === 'Event Date' && eventDate.value) {
    // <input type="date"> already gives YYYY-MM-DD
    query.value = { searchBy: 'date', eventDate: eventDate.value }
  } else {
    return
  }
  execute()
}

function openEvent(id) {
  router.push({ name: 'eventdetails', params: { id } })
}
</script>
