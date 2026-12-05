<!-- This view shows a list of services. Users can search for services and click on a service to be redirected to another component that displays the service's details -->
<template>
  <main>
    <div>
      <!--Header-->
      <h1 class="font-bold text-4xl text-red-700 tracking-widest text-center mt-10">
        Find Services
      </h1>
    </div>
    <div class="px-10 pt-20">
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
        <h2 class="text-2xl font-bold">Search Service By</h2>
        <!-- Displays Service Name and Description selection -->
        <div class="flex flex-col">
          <label for="service-search-by" class="sr-only">Search services by</label>
          <select id="service-search-by"
            class="rounded-md border-gray-300 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
            v-model="searchBy">
            <option value="Service Name">Service Name</option>
            <option value="Service Description">Service Description</option>
          </select>
        </div>
        <!--Display service name search field-->
        <div class="flex flex-col" v-if="searchBy === 'Service Name'">
          <label class="block">
            <span class="sr-only">Service name</span>
            <input type="text"
              class="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
              v-model="name" @keyup.enter="handleSubmitForm" placeholder="Enter service name" />
          </label>
        </div>
        <!--Display service description search field-->
        <div class="flex flex-col" v-if="searchBy === 'Service Description'">
          <label class="block">
            <span class="sr-only">Service description</span>
            <input type="text"
              class="w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
              v-model="description" @keyup.enter="handleSubmitForm" placeholder="Enter service description" />
          </label>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
        <div></div>
        <div></div>
        <div class="mt-5 grid-cols-2">
          <!--Clear Search button-->
          <button class="mr-10 border border-red-700 bg-white text-red-700 rounded" @click="clearSearch" type="button">
            Clear Search
          </button>
          <!--Search Service button-->
          <button class="bg-red-700 text-white rounded" @click="handleSubmitForm" type="button">
            Search Service
          </button>
        </div>
      </div>
    </div>

    <hr class="mt-10 mb-10" />
    <!-- Display Found Data -->
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
      <div class="ml-10">
        <h2 class="text-2xl font-bold">List of Services</h2>
        <h3 class="italic">Click table row to view service details</h3>
      </div>
      <div class="flex flex-col col-span-2">
        <!-- Loading state -->
        <p v-if="loading" class="p-4 text-gray-600 italic" role="status">
          Loading services…
        </p>

        <!-- Error state with retry -->
        <div v-else-if="error" class="p-4 rounded border border-red-300 bg-red-50 text-red-800" role="alert">
          <p class="font-semibold">Couldn't load services: {{ error }}</p>
          <button class="mt-2 bg-red-700 text-white rounded" type="button" @click="execute()">
            Retry
          </button>
        </div>

        <!-- Empty state -->
        <p v-else-if="!services || services.length === 0" class="p-4 text-gray-600">
          {{ query ? 'No services match your search.' : 'No services have been added yet.' }}
        </p>

        <!-- F3: Reusable DataTable for service lists-->
        <DataTable
          v-else
          :columns="columns"
          :rows="services ?? []"
          @row-click="row => openService(row._id)"
        />
      </div>
    </div>
  </main>
</template>

<script setup>
// Migrated from Options API to Composition API (<script setup>):
// - data() fields (services, searchBy, name, description, hoverId) -> ref()
// - mounted() -> onMounted()
// - methods (loadData, handleSubmitForm) -> plain functions (clearSearch, handleSubmitForm)
// - this.$router -> useRouter()
// - services/loading/error now come from the shared useApi() composable (F2)
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getServices, searchServices } from '../api/api'
import { useApi } from '../composables/useApi'
import DataTable from '../components/DataTable.vue'

const router = useRouter()
// F3: Columns for the reusable service table.
const columns = [
  {
    label: 'Service Name',
    field: 'name'
  },
  {
    label: 'Service Description',
    field: 'description'
  }
]
// Search form fields
const searchBy = ref('')
const name = ref('')
const description = ref('')

// The active search. null means "show all services".
const query = ref(null)

const { data: services, loading, error, execute } = useApi(() =>
  query.value ? searchServices(query.value) : getServices()
)

onMounted(() => execute())

// Clear the search form and reload all services
function clearSearch() {
  searchBy.value = ''
  name.value = ''
  description.value = ''
  query.value = null
  execute()
}

// Run a search by name or description
function handleSubmitForm() {
  if (searchBy.value === 'Service Name' && name.value) {
    query.value = { searchBy: 'name', name: name.value }
  } else if (searchBy.value === 'Service Description' && description.value) {
    query.value = { searchBy: 'description', description: description.value }
  } else {
    return
  }
  execute()
}

function openService(id) {
  router.push({ name: 'servicedetails', params: { id } })
}
</script>
