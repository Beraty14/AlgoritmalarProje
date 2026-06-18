import axios from 'axios';
import { logger } from './utils/logger';

const API_BASE = 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' }
});

api.interceptors.request.use(request => {
  logger.info('API', `İstek: ${request.method.toUpperCase()} ${request.url}`);
  return request;
});

api.interceptors.response.use(
  response => {
    logger.success('API', `Yanıt: ${response.config.url}`, response.data);
    return response;
  },
  error => {
    logger.error('API', `Hata: ${error.config?.url}`, error.response?.data || error.message);
    return Promise.reject(error);
  }
);

export const alignNeedlemanWunsch = (data) =>
  api.post('/api/align/needleman-wunsch', data).then(r => r.data);

export const alignSmithWaterman = (data) =>
  api.post('/api/align/smith-waterman', data).then(r => r.data);

export const searchBLAST = (data) =>
  api.post('/api/search/blast', data).then(r => r.data);

export const alignBWA = (data) =>
  api.post('/api/align/bwa-mem', data).then(r => r.data);

export const runFullPipeline = (data) =>
  api.post('/api/pipeline/full', data).then(r => r.data);

export const uploadFullPipeline = (formData) =>
  api.post('/api/pipeline/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }).then(r => r.data);

export const uploadAlignmentOnly = (formData) =>
  api.post('/api/align/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }).then(r => r.data);

export const getClinVarDB = () =>
  api.get('/api/clinvar/database').then(r => r.data);

export const getSampleSequences = () =>
  api.get('/api/samples/sequences').then(r => r.data);

export const getJobStatus = (jobId) =>
  api.get(`/api/jobs/${jobId}`).then(r => r.data);

export const getPubMedArticles = (query) =>
  api.get(`/api/pubmed/search?query=${query}`).then(r => r.data);

export const getHealthCheck = () =>
  api.get('/api/health').then(r => r.data);

export const autoDetectPipeline = (formData) =>
  api.post('/api/pipeline/auto', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }).then(r => r.data);

export const getBuiltinReferences = () =>
  api.get('/api/references/builtin').then(r => r.data);

export default api;
