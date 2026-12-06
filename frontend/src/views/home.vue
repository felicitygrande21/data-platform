<!-- This is the home view - which shows a dashboard -->
<template>
  <main>
    <div>
      <h1 class="font-bold text-4xl text-red-700 tracking-widest text-center mt-10">
        Dashboard
      </h1>
      <br />

      <!-- Events Attendance -->
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
        <div class="ml-10"></div>

        <div class="flex flex-col col-span-2">
          <h1 class="font-bold text-4xl text-red-700 tracking-widest text-center mt-10">
            Events Attendance
          </h1>

          <!-- F2: Loading state -->
          <p v-if="loading" class="p-4 text-gray-600 italic" role="status">
            Loading events...
          </p>

          <!-- F2: Error state with retry -->
          <div
            v-else-if="error"
            class="p-4 rounded border border-red-300 bg-red-50 text-red-800"
            role="alert"
          >
            <p class="font-semibold">
              Couldn't load events: {{ error }}
            </p>
            <button
              class="mt-2 bg-red-700 text-white rounded"
              type="button"
              @click="getAttendanceData()"
            >
              Retry
            </button>
          </div>

          <!-- F2: Empty state -->
          <div v-else-if="!recentEvents.length" class="flex justify-center mt-10">
            No events found.
          </div>

          <!-- Event attendance table and chart -->
          <div v-else>
            <table class="min-w-full shadow-md rounded">
              <thead class="bg-gray-50 text-xl">
                <tr>
                  <th class="p-4 text-left">Event Name</th>
                  <th class="p-4 text-left">Event Date</th>
                  <th class="p-4 text-left">Number of Attendees</th>
                </tr>
              </thead>

              <tbody class="divide-y divide-gray-300">
                <tr v-for="event in recentEvents" :key="event._id">
                  <td class="p-2 text-left">{{ event.name }}</td>
                  <td class="p-2 text-left">{{ formatDate(event.date) }}</td>
                  <td class="p-2 text-left">{{ event.attendees?.length ?? 0 }}</td>
                </tr>
              </tbody>
            </table>

            <AttendanceChart
              :label="labels"
              :chart-data="chartData"
            />
          </div>
        </div>
      </div>

      <!-- Clients by Zip Code -->
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
        <div class="ml-10"></div>

        <div class="flex flex-col col-span-2">
          <h1 class="font-bold text-4xl text-red-700 tracking-widest text-center mt-10">
            Clients by Zip Code
          </h1>

          <!-- F2: Loading state -->
          <p v-if="zipLoading" class="p-4 text-gray-600 italic" role="status">
            Loading clients...
          </p>

          <!-- F2: Error state with retry -->
          <div
            v-else-if="zipError"
            class="p-4 rounded border border-red-300 bg-red-50 text-red-800"
            role="alert"
          >
            <p class="font-semibold">
              Couldn't load clients: {{ zipError }}
            </p>
            <button
              class="mt-2 bg-red-700 text-white rounded"
              type="button"
              @click="getZipData()"
            >
              Retry
            </button>
          </div>

          <!-- F2: Empty state -->
          <div v-else-if="!zips.length" class="flex justify-center mt-10">
            No clients found.
          </div>

          <!-- Client ZIP code table and chart -->
          <div v-else>
            <table class="min-w-full shadow-md rounded">
              <thead class="bg-gray-50 text-xl">
                <tr>
                  <th class="p-4 text-left">Zip Number</th>
                  <th class="p-4 text-left">Client Count</th>
                </tr>
              </thead>

              <tbody class="divide-y divide-gray-300">
                <tr v-for="zip in zips" :key="zip._id">
                  <td class="p-2 text-left">{{ zip._id }}</td>
                  <td class="p-2 text-left">{{ zip.count }}</td>
                </tr>
              </tbody>
            </table>

            <div class="flex justify-center mt-10">
              <ZipChart
                :label="zipLabels"
                :chart-data="zipChartData"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </main>
</template>
<script setup>
// Migrated dashboard from Options API to Composition API.
// Replaced data() with reactive state and computed properties.
// Replaced mounted() with onMounted() to load attendance and ZIP code data.
// F2: Integrated useApi() for centralized API and error handling.

import { computed, onMounted } from 'vue'
import { useApi } from '../composables/useApi.js'
import AttendanceChart from '../components/barChart.vue'
import ZipChart from '../components/donutZipChart.vue'
import { getAttendance, getClientsByZipCode } from '../api/api'

// F2: Shared API handling for event attendance.
const {
  data: attendanceData,
  loading,
  error,
  execute: getAttendanceData
} = useApi(getAttendance)

// F2: Shared API handling for client ZIP code data.
const {
  data: zipData,
  loading: zipLoading,
  error: zipError,
  execute: getZipData
} = useApi(getClientsByZipCode)

// Dashboard data.
const recentEvents = computed(() => attendanceData.value ?? [])
const zips = computed(() => zipData.value ?? [])

// Event attendance chart data.
const labels = computed(() =>
  recentEvents.value.map(
    item => `${item.name} (${formatDate(item.date)})`
  )
)

const chartData = computed(() =>
  recentEvents.value.map(item => item.attendees?.length ?? 0)
)

// Client ZIP code chart data.
const zipLabels = computed(() =>
  zips.value.map(item => item._id)
)

const zipChartData = computed(() =>
  zips.value.map(item => item.count)
)

//Load dashboard data
onMounted(() => {
  getAttendanceData()
  getZipData()
})

// Format event date
function formatDate(date) {
  const isoDate = new Date(date)
  const year = isoDate.getUTCFullYear()
  const month = String(isoDate.getUTCMonth() + 1).padStart(2, '0')
  const day = String(isoDate.getUTCDate()).padStart(2, '0')

  return `${month}/${day}/${year}`
}
</script>
