# Imagen base ligera con Node.js 20
FROM node:20-alpine

# Directorio de trabajo dentro del contenedor
WORKDIR /app

# Copiar definiciones de dependencias e instalarlas
COPY package*.json ./
RUN npm install

# Copiar el resto del código del panel admin
COPY . .

# Exponer el puerto de desarrollo de Vite para panel admin
EXPOSE 5174

# Iniciar servidor de desarrollo accesible desde fuera del contenedor
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5174"]
