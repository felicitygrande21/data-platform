// useApi: shared loading / data / error state for any API call (task F2)
//
//   const { data, loading, error, execute } = useApi(() => getEvents())
//
// - loading is true while the request is in flight, false otherwise
// - data holds the result on success and stays null until then
// - error is a short, human-readable string on failure, null otherwise
// - execute() runs the call (on mount, after a search, or as a retry)
//
// Error messages come from the Axios response interceptor in api/api.js,
// so components never translate errors themselves.
import { ref, shallowRef } from 'vue'

export function useApi(apiCall) {
  const data = shallowRef(null)
  const loading = ref(false)
  const error = ref(null)

  // Each call gets an id. If a slower, older request finishes after a newer
  // one, its result is ignored so stale rows never replace fresh ones.
  let latestCall = 0

  async function execute(...args) {
    const callId = ++latestCall
    loading.value = true
    error.value = null
    try {
      const result = await apiCall(...args)
      if (callId === latestCall) data.value = result
      return result
    } catch (err) {
      if (callId === latestCall) {
        error.value = err?.message || 'Something went wrong. Please try again.'
      }
      return null
    } finally {
      if (callId === latestCall) loading.value = false
    }
  }

  return { data, loading, error, execute }
}
