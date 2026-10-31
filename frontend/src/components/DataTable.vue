<template>
  <div class="w-full">
    <table class="min-w-full shadow-md rounded">
      <thead class="bg-gray-50 text-xl">
        <tr>
          <th
            v-for="column in columns"
            :key="column.field"
            class="p-4 text-left cursor-pointer select-none"
            @click="sortBy(column.field)"
          >
            {{ column.label }}
            <span v-if="sortField === column.field">
              {{ sortDirection === 'asc' ? '▲' : '▼' }}
            </span>
          </th>
        </tr>
      </thead>

      <tbody class="divide-y divide-gray-300">
        <tr v-if="paginatedRows.length === 0">
          <td
            :colspan="columns.length || 1"
            class="p-4 text-center"
          >
            No results
          </td>
        </tr>

        <tr
          v-for="(row, index) in paginatedRows"
          :key="row._id ?? row.id ?? index"
          class="cursor-pointer hover:bg-red-100"
          @click="emit('row-click', row)"
        >
          <td
            v-for="column in columns"
            :key="column.field"
            class="p-2 text-left"
          >
            {{
              column.render
                ? column.render(row[column.field], row)
                : row[column.field]
            }}
          </td>
        </tr>
      </tbody>
    </table>

    <div class="flex justify-between items-center mt-4">
      <p>
        Showing {{ startRow }}-{{ endRow }} of {{ sortedRows.length }}
      </p>

      <div class="flex gap-2">
        <button
          class="border border-red-700 text-red-700 rounded px-3 py-1"
          :disabled="currentPage === 1"
          @click="currentPage--"
        >
          Previous
        </button>

        <button
          class="border border-red-700 text-red-700 rounded px-3 py-1"
          :disabled="currentPage >= totalPages"
          @click="currentPage++"
        >
          Next
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'

// F3: Reusable table accepts columns and rows from list views.
const props = defineProps({
  columns: {
    type: Array,
    required: true
  },
  rows: {
    type: Array,
    required: true
  }
})

const emit = defineEmits(['row-click'])

const currentPage = ref(1)
const sortField = ref(null)
const sortDirection = ref(null)

// Sort ascending, descending, then return to original order.
const sortedRows = computed(() => {
  const result = [...props.rows]

  if (!sortField.value || !sortDirection.value) {
    return result
  }

  return result.sort((a, b) => {
    const column = props.columns.find(
      col => col.field === sortField.value
    )

    const getValue = row => {
      const value = row[sortField.value]
      return column?.render
        ? column.render(value, row)
        : value
    }

    const valueA = getValue(a)
    const valueB = getValue(b)

    const comparison = String(valueA ?? '').localeCompare(
      String(valueB ?? ''),
      undefined,
      { numeric: true, sensitivity: 'base' }
    )

    return sortDirection.value === 'asc'
      ? comparison
      : -comparison
  })
})

// Display 10 rows per page.
const totalPages = computed(() =>
  Math.max(1, Math.ceil(sortedRows.value.length / 10))
)

const paginatedRows = computed(() => {
  const start = (currentPage.value - 1) * 10
  return sortedRows.value.slice(start, start + 10)
})

const startRow = computed(() =>
  sortedRows.value.length === 0
    ? 0
    : (currentPage.value - 1) * 10 + 1
)

const endRow = computed(() =>
  Math.min(currentPage.value * 10, sortedRows.value.length)
)

// Cycle between ascending, descending, and unsorted.
function sortBy(field) {
  if (sortField.value !== field) {
    sortField.value = field
    sortDirection.value = 'asc'
  } else if (sortDirection.value === 'asc') {
    sortDirection.value = 'desc'
  } else {
    sortField.value = null
    sortDirection.value = null
  }

  currentPage.value = 1
}

// Reset pagination whenever search results change.
watch(
  () => props.rows,
  () => {
    currentPage.value = 1
  },
  { deep: true, flush: 'sync' }
)
</script>