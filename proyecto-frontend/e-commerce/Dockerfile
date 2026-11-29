# Imagen base ligera con Node.js 20
FROM node:20-alpine

# Directorio de trabajo dentro del contenedor
WORKDIR /app

# Copiar definiciones de dependencias e instalarlas
COPY package*.json ./
RUN npm install

# Copiar el resto del código del e-commerce
COPY . .

# Exponer el puerto de desarrollo de Vite
EXPOSE 5173

# Iniciar servidor de desarrollo accesible desde fuera del contenedor
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173"]
