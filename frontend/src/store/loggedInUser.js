// This pinia store contains state with respect to whether a user is logged in 
import { defineStore } from 'pinia'
import { useToast } from 'vue-toastification'
import { loginUser, logoutUser, setAuthHeader } from '../api/api' // import API calls
import jwt_decode from 'jwt-decode'; // import JSON Web Token decoder to decode the token into the user's information

//Notifications
const toast = useToast()

// Defining a store
export const useLoggedInUserStore = defineStore({
  id: 'loggedInUser',
  state: () => {
    return {
      name: "",
      role: "",
      isLoggedIn: false
    }
  },
  actions: {
    // Restore the session from a saved token when the page is refreshed
    restoreSession() {
      const token = localStorage.getItem('authToken');
      if (!token) return;
      try {
        const decoded = jwt_decode(token);
        if (decoded.exp && decoded.exp * 1000 <= Date.now()) {
          throw new Error('Token expired');
        }
        if (!decoded.role) {
          throw new Error('Token has no role');
        }
        setAuthHeader(token);
        this.$patch({ isLoggedIn: true, role: decoded.role, name: decoded.name });
      } catch (error) {
        logoutUser();
      }
    },
    async login(username, password) {
      try {
        const token = await loginUser(username, password);
        // Get the user's name and role from the JWT token
        const decodedToken = jwt_decode(token);
        this.$patch({
          isLoggedIn: true,
          role: decodedToken.role,
          name: decodedToken.name
        });
        this.$router.push("/");
        toast.success("Login Sucessful!")

      } catch ( error ) {
        toast.error(error.message)
      }
    },
    logout() {
      logoutUser();
      // Reset value after user log out
      this.$patch({
        name: "",
        role: "",
        isLoggedIn: false
      });
      this.$router.push("/");
      toast.info("You have been logged out!")
    }
  },
});