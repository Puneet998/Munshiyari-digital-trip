import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  try {
    const saved = localStorage.getItem('mrc_participant');
    if (saved) {
      const participant = JSON.parse(saved);
      if (participant?.mobileNumber) {
        config.headers['x-participant-mobile'] = participant.mobileNumber;
      }
    }
  } catch {
    // ignore storage parse errors
  }
  return config;
});

export default api;
