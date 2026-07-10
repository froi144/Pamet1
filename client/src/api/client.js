import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api';

const apiClient = axios.create({ baseURL: BASE_URL });

// Attach the JWT (if present) to every request.
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('pamet_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// On 401, clear the session so the app redirects to login.
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('pamet_token');
      localStorage.removeItem('pamet_user');
    }
    return Promise.reject(error);
  }
);

export default apiClient;
