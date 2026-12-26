import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins:[react()],
  server:{
    proxy:{"/api":"http://127.0.0.1:5180"},
    // Browser profiles and QA recordings can lock files while Vite is watching.
    watch:{ignored:['**/.tmp/**','**/qa/**','**/backup*/**']}
  },
  build:{chunkSizeWarningLimit:1600}
});
