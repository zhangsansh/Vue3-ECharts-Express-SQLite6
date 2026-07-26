import http from './http'

export const loginApi = (data) => http.post('/auth/login', data)
export const meApi = () => http.get('/auth/me')

export const getUsersApi = (params) => http.get('/users', { params })
export const createUserApi = (data) => http.post('/users', data)
export const updateUserApi = (id, data) => http.put(`/users/${id}`, data)
export const deleteUserApi = (id) => http.delete(`/users/${id}`)

export const getDiseasesApi = (params) => http.get('/diseases', { params })
export const getDiseaseMetaApi = () => http.get('/diseases/meta')
export const createDiseaseApi = (data) => http.post('/diseases', data)
export const updateDiseaseApi = (id, data) => http.put(`/diseases/${id}`, data)
export const deleteDiseaseApi = (id) => http.delete(`/diseases/${id}`)
export const importDiseasesApi = (formData) =>
  http.post('/diseases/import', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
export const exportDiseasesApi = () =>
  http.get('/diseases/export', { responseType: 'blob' })

export const getOverviewApi = () => http.get('/dashboard/overview')
export const getMapDataApi = () => http.get('/dashboard/map')
export const getRegionDataApi = (name) => http.get(`/dashboard/region/${encodeURIComponent(name)}`)
export const getChartsApi = () => http.get('/dashboard/charts')
export const getGlDataApi = () => http.get('/dashboard/gl')

export const getSessionsApi = () => http.get('/training/sessions')
export const getSessionMetricsApi = (id) => http.get(`/training/sessions/${id}/metrics`)
export const createSessionApi = (data) => http.post('/training/sessions', data)
export const updateSessionParamsApi = (id, data) => http.put(`/training/sessions/${id}/params`, data)
export const stopSessionApi = (id) => http.post(`/training/sessions/${id}/stop`)

export const predictApi = (formData) =>
  http.post('/predict', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
export const getPredictLogsApi = () => http.get('/predict/logs')
export const getPredictCatalogApi = () => http.get('/predict/catalog')

export const getDbSettingsApi = () => http.get('/settings/db')
export const createDbSettingApi = (data) => http.post('/settings/db', data)
export const activateDbSettingApi = (id) => http.put(`/settings/db/${id}/activate`)
export const deleteDbSettingApi = (id) => http.delete(`/settings/db/${id}`)
export const testDbApi = () => http.get('/settings/test-db')
