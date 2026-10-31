import { createApp, markRaw } from "vue";
import router from "./router";
import App from "./App.vue";
import "./index.css";
import Toast from "vue-toastification";
// Import the CSS or use your own!
import "vue-toastification/dist/index.css";
//state management library
import { createPinia } from 'pinia'

const app = createApp(App);

//create a pinia root store
const pinia = createPinia();
//pinia should be able to use router - has to be setup as plugin
pinia.use(({ store }) => {
  store.$router = markRaw(router)
});

//add pinia object to our instance
app.use(pinia)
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
