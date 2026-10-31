import { createApp, markRaw } from "vue";
import router from "./router";
import App from "./App.vue";
import "./index.css";
import Toast from "vue-toastification";
// Import the CSS or use your own!
import "vue-toastification/dist/index.css";
//state management library
import { createPinia } from 'pinia'
import { useLoggedInUserStore } from './store/loggedInUser'

const app = createApp(App);

//create a pinia root store
const pinia = createPinia();
//pinia should be able to use router - has to be setup as plugin
pinia.use(({ store }) => {
  store.$router = markRaw(router)
});

//add pinia object to our instance
app.use(pinia)

// restore the session from the saved token BEFORE the router starts,
// otherwise a refresh sends the user back to the login page
const userStore = useLoggedInUserStore()
userStore.restoreSession()

app.use(router);

const options = {
  position: 'bottom-right',
  // If a view passes an Error object to toast.error(), show its readable
  // message (set by the Axios interceptor) instead of a blank toast.
  filterBeforeCreate: (toast) => {
    if (toast.content instanceof Error) toast.content = toast.content.message;
    return toast;
  }
};
app.use(Toast, options);
app.mount("#app");