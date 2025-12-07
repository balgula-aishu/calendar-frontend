// import axios from "axios";

// const API = axios.create({
//   baseURL: "http://localhost:5000/api",
// });

// API.interceptors.request.use((req) => {
//   const token = localStorage.getItem("token");
//   console.log("TOKEN SENT:", token);   // Debugging line
//   if (token) {
//     req.headers.Authorization = `Bearer ${token}`;
//   }
//   return req;
// });

// export default API;

// src/services/api.js
import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:5000/api",
});

// attach token properly using "config"
API.interceptors.request.use(
  (config) => {
    try {
      const token = localStorage.getItem("token");
      console.log("TOKEN SENT:", token); // debugging - remove in prod
      if (token) {
        // ensure headers object exists
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (err) {
      console.warn("Failed to attach token to request", err);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default API;

