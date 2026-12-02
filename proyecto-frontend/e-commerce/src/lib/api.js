import axios from 'axios'

const api = axios.create({
  // Cambiamos el localhost de respaldo por tu URL real de Render
  baseURL: import.meta.env.VITE_API_URL || 'https://dulce-gusto-backend-c299.onrender.com/api',
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api