import api from './client'

export const uploadDocument   = (formData)           => api.post('/upload', formData)
export const getPredictions   = (sessionId)          => api.get(`/predict/${sessionId}`)
export const chooseTitle      = (sessionId, title)   => api.post(`/predict/${sessionId}/choose`, { chosen_title: title })
export const generateExam     = (sessionId)          => api.post(`/exam/${sessionId}/generate`)
export const submitAnswers    = (sessionId, answers) => api.post(`/exam/${sessionId}/submit`, { answers })
export const evaluateSession  = (sessionId)          => api.post(`/evaluate/${sessionId}`)
export const getRecommend     = (sessionId)          => api.get(`/recommend/${sessionId}`)
export const getHistory       = ()                   => api.get('/history')
export const getSessionDetail = (sessionId)          => api.get(`/history/${sessionId}`)