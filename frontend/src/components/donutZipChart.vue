<template>
  <div class="w-1/2">
    <canvas class="p-10" ref="zipChart"></canvas>
  </div>
</template>


// Migrated doughnut chart from Options API to Composition API.
// Uses defineProps() for chart data and onMounted() to create the chart.
// Added watch() for data updates and onBeforeUnmount() to destroy the chart.
<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { Chart, registerables } from 'chart.js'

Chart.register(...registerables)

const props = defineProps({
  label: {
    type: Array,
    default: () => []
  },
  chartData: {
    type: Array,
    default: () => []
  }
})

const zipChart = ref(null)
let chart = null

function createChart() {
  if (!zipChart.value) return

  chart = new Chart(zipChart.value, {
    type: 'doughnut',
    data: {
      labels: props.label,
      datasets: [
        {
          borderWidth: 1,
          data: props.chartData
        }
      ]
    },
    options: {
      plugins: {
        legend: {
          display: false
        },
        title: {
          display: true,
          text: 'Clients by Zip Code'
        }
      },
      responsive: true,
      maintainAspectRatio: true
    }
  })
}

onMounted(() => {
  createChart()
})

watch(
  () => [props.label, props.chartData],
  () => {
    if (chart) {
      chart.data.labels = props.label
      chart.data.datasets[0].data = props.chartData
      chart.update()
    }
  }
)

onBeforeUnmount(() => {
  if (chart) {
    chart.destroy()
    chart = null
  }
})
</script>
