<template>
  <div>
    <canvas class="p-10" ref="attendanceChart"></canvas>
  </div>
</template>


// Migrated Chart.js component from Options API to Composition API.
// Replaced props with defineProps() and mounted() with onMounted().
// Uses watch() to update chart data and onBeforeUnmount() for cleanup.
<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { Chart, registerables, Colors } from 'chart.js'

Chart.register(...registerables)
Chart.register(Colors)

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
const attendanceChart = ref(null)
let chart = null

function createChart() {
  if (!attendanceChart.value) return

  chart = new Chart(attendanceChart.value, {
    type: 'bar',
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
      scales: {
        y: {
          ticks: {
            stepSize: 1
          }
        },
        x: {
          grid: {
            display: false
          }
        }
      },
      plugins: {
        legend: {
          display: false
        },
        title: {
          display: true,
          text: 'Attendance Chart'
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

