import axios from "axios";

export const adminTokenKey = "plateful-admin-token";

const adminApi = axios.create();

adminApi.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(adminTokenKey);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

adminApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      sessionStorage.getItem(adminTokenKey)
    ) {
      sessionStorage.removeItem(adminTokenKey);
      window.location.reload();
    }
    return Promise.reject(error);
  }
);

export default adminApi;
