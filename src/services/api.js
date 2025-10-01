/**
 * Cavendish Auto Services API Service
 * Handles all communication with Django backend
 */

import axios from 'axios'
import AsyncStorage from '@react-native-async-storage/async-storage'
import Config from 'react-native-config'

// API Configuration
const API_BASE_URL = Config.API_BASE_URL || 'http://localhost:8000/api/v1'
const API_TIMEOUT = parseInt(Config.API_TIMEOUT) || 30000

// Create axios instance
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
})

// Request interceptor - Add auth token
apiClient.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('access_token')
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
      
      // Add device info headers
      config.headers['X-Device-Type'] = 'mobile'
      config.headers['X-App-Version'] = Config.APP_VERSION || '1.0.0'
      
      console.log('API Request:', {
        method: config.method,
        url: config.url,
        hasAuth: !!token,
      })
      
      return config
    } catch (error) {
      console.error('Request interceptor error:', error)
      return config
    }
  },
  (error) => {
    console.error('Request error:', error)
    return Promise.reject(error)
  }
)

// Response interceptor - Handle auth and errors
apiClient.interceptors.response.use(
  (response) => {
    console.log('API Response:', {
      status: response.status,
      url: response.config.url,
      data: response.data,
    })
    return response
  },
  async (error) => {
    const originalRequest = error.config
    
    console.error('API Error:', {
      status: error.response?.status,
      url: error.config?.url,
      message: error.message,
    })

    // Handle 401 Unauthorized - Token expired
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true
      
      try {
        const refreshToken = await AsyncStorage.getItem('refresh_token')
        if (refreshToken) {
          const response = await axios.post(`${API_BASE_URL}/auth/token/refresh/`, {
            refresh: refreshToken,
          })
          
          const newToken = response.data.access
          await AsyncStorage.setItem('access_token', newToken)
          
          // Retry original request with new token
          originalRequest.headers.Authorization = `Bearer ${newToken}`
          return apiClient(originalRequest)
        } else {
          // No refresh token, redirect to login
          await clearAuthTokens()
          // Navigate to login screen
          // navigationRef.current?.reset({ index: 0, routes: [{ name: 'Login' }] })
        }
      } catch (refreshError) {
        console.error('Token refresh failed:', refreshError)
        await clearAuthTokens()
        // Navigate to login screen
      }
    }
    
    return Promise.reject(error)
  }
)

// Helper function to clear auth tokens
const clearAuthTokens = async () => {
  try {
    await AsyncStorage.multiRemove(['access_token', 'refresh_token', 'user_data'])
  } catch (error) {
    console.error('Error clearing auth tokens:', error)
  }
}

// Authentication API endpoints
export const authAPI = {
  // Login
  login: async (credentials) => {
    const response = await apiClient.post('/auth/login/', credentials)
    return response.data
  },
  
  // Register
  register: async (userData) => {
    const response = await apiClient.post('/auth/register/', userData)
    return response.data
  },
  
  // Logout
  logout: async () => {
    const refreshToken = await AsyncStorage.getItem('refresh_token')
    if (refreshToken) {
      await apiClient.post('/auth/logout/', { refresh: refreshToken })
    }
    await clearAuthTokens()
  },
  
  // Refresh token
  refreshToken: async (refreshToken) => {
    const response = await apiClient.post('/auth/token/refresh/', {
      refresh: refreshToken,
    })
    return response.data
  },
  
  // Get user profile
  getProfile: async () => {
    const response = await apiClient.get('/auth/profile/')
    return response.data
  },
  
  // Update profile
  updateProfile: async (profileData) => {
    const response = await apiClient.patch('/auth/profile/', profileData)
    return response.data
  },
  
  // Change password
  changePassword: async (passwordData) => {
    const response = await apiClient.post('/auth/change-password/', passwordData)
    return response.data
  },
  
  // Reset password
  resetPassword: async (email) => {
    const response = await apiClient.post('/auth/reset-password/', { email })
    return response.data
  },
}

// Client API endpoints
export const clientAPI = {
  // Get client dashboard data
  getDashboard: async () => {
    const response = await apiClient.get('/client/dashboard/')
    return response.data
  },
  
  // Get client vehicles
  getVehicles: async (params = {}) => {
    const response = await apiClient.get('/client/vehicles/', { params })
    return response.data
  },
  
  // Get single vehicle
  getVehicle: async (vehicleId) => {
    const response = await apiClient.get(`/client/vehicles/${vehicleId}/`)
    return response.data
  },
  
  // Update vehicle
  updateVehicle: async (vehicleId, vehicleData) => {
    const response = await apiClient.patch(`/client/vehicles/${vehicleId}/`, vehicleData)
    return response.data
  },
  
  // Get vehicle documents
  getVehicleDocuments: async (vehicleId) => {
    const response = await apiClient.get(`/client/vehicles/${vehicleId}/documents/`)
    return response.data
  },
  
  // Download document
  downloadDocument: async (documentId) => {
    const response = await apiClient.get(`/client/documents/${documentId}/download/`, {
      responseType: 'blob',
    })
    return response.data
  },
  
  // Get available drivers
  getDrivers: async (params = {}) => {
    const response = await apiClient.get('/client/drivers/', { params })
    return response.data
  },
  
  // Assign driver to vehicle
  assignDriver: async (vehicleId, driverId) => {
    const response = await apiClient.post(`/client/vehicles/${vehicleId}/assign-driver/`, {
      driver_id: driverId,
    })
    return response.data
  },
  
  // Get wallet information
  getWallet: async () => {
    const response = await apiClient.get('/client/wallet/')
    return response.data
  },
  
  // Get wallet transactions
  getTransactions: async (params = {}) => {
    const response = await apiClient.get('/client/wallet/transactions/', { params })
    return response.data
  },
  
  // Add funds to wallet
  addFunds: async (amount, paymentMethod) => {
    const response = await apiClient.post('/client/wallet/add-funds/', {
      amount,
      payment_method: paymentMethod,
    })
    return response.data
  },
  
  // Get invoices
  getInvoices: async (params = {}) => {
    const response = await apiClient.get('/client/invoices/', { params })
    return response.data
  },
  
  // Get notifications
  getNotifications: async (params = {}) => {
    const response = await apiClient.get('/client/notifications/', { params })
    return response.data
  },
  
  // Mark notification as read
  markNotificationRead: async (notificationId) => {
    const response = await apiClient.patch(`/client/notifications/${notificationId}/`, {
      is_read: true,
    })
    return response.data
  },
}

// Driver API endpoints
export const driverAPI = {
  // Get driver dashboard
  getDashboard: async () => {
    const response = await apiClient.get('/driver/dashboard/')
    return response.data
  },
  
  // Get available jobs
  getAvailableJobs: async (params = {}) => {
    const response = await apiClient.get('/driver/jobs/available/', { params })
    return response.data
  },
  
  // Get assigned jobs
  getAssignedJobs: async (params = {}) => {
    const response = await apiClient.get('/driver/jobs/assigned/', { params })
    return response.data
  },
  
  // Get job details
  getJobDetails: async (jobId) => {
    const response = await apiClient.get(`/driver/jobs/${jobId}/`)
    return response.data
  },
  
  // Accept job
  acceptJob: async (jobId) => {
    const response = await apiClient.post(`/driver/jobs/${jobId}/accept/`)
    return response.data
  },
  
  // Decline job
  declineJob: async (jobId, reason) => {
    const response = await apiClient.post(`/driver/jobs/${jobId}/decline/`, {
      reason,
    })
    return response.data
  },
  
  // Start job
  startJob: async (jobId, location) => {
    const response = await apiClient.post(`/driver/jobs/${jobId}/start/`, {
      location,
    })
    return response.data
  },
  
  // Complete job
  completeJob: async (jobId, completionData) => {
    const response = await apiClient.post(`/driver/jobs/${jobId}/complete/`, completionData)
    return response.data
  },
  
  // Upload job photos
  uploadJobPhotos: async (jobId, photos) => {
    const formData = new FormData()
    photos.forEach((photo, index) => {
      formData.append(`photo_${index}`, {
        uri: photo.uri,
        type: photo.type,
        name: photo.name,
      })
    })
    
    const response = await apiClient.post(`/driver/jobs/${jobId}/photos/`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
    return response.data
  },
  
  // Get driver earnings
  getEarnings: async (params = {}) => {
    const response = await apiClient.get('/driver/earnings/', { params })
    return response.data
  },
  
  // Update location
  updateLocation: async (location) => {
    const response = await apiClient.post('/driver/location/', location)
    return response.data
  },
  
  // Get driver profile
  getProfile: async () => {
    const response = await apiClient.get('/driver/profile/')
    return response.data
  },
  
  // Update driver profile
  updateProfile: async (profileData) => {
    const response = await apiClient.patch('/driver/profile/', profileData)
    return response.data
  },
  
  // Upload driver documents
  uploadDocuments: async (documents) => {
    const formData = new FormData()
    documents.forEach((doc) => {
      formData.append(doc.type, {
        uri: doc.uri,
        type: doc.mimeType,
        name: doc.name,
      })
    })
    
    const response = await apiClient.post('/driver/documents/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
    return response.data
  },
}

// Shared/Common API endpoints
export const commonAPI = {
  // Upload file
  uploadFile: async (file, type = 'general') => {
    const formData = new FormData()
    formData.append('file', {
      uri: file.uri,
      type: file.type,
      name: file.name || `file_${Date.now()}`,
    })
    formData.append('type', type)
    
    const response = await apiClient.post('/common/upload/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
    return response.data
  },
  
  // Get app configuration
  getConfig: async () => {
    const response = await apiClient.get('/common/config/')
    return response.data
  },
  
  // Report issue
  reportIssue: async (issueData) => {
    const response = await apiClient.post('/common/support/', issueData)
    return response.data
  },
  
  // Get app version info
  getVersionInfo: async () => {
    const response = await apiClient.get('/common/version/')
    return response.data
  },
}

// Export the configured axios instance for custom requests
export default apiClient
