# Repl Maker - PPTX Generator

Este proyecto es una aplicación web para generar presentaciones PowerPoint (.pptx) a partir de archivos CSV e imágenes.

## Características

- Subida de archivo CSV con datos de eventos.
- Opcional: Subida de imagen para el diseño de la diapositiva.
- Generación automática de presentaciones agrupadas por fecha y ubicación.
- Descarga de un archivo ZIP con las presentaciones generadas.
- Registro de generaciones en base de datos.

## Requisitos

- Node.js (v20 o superior recomendado)
- NPM

## Instalación

1.  Instalar dependencias:
    ```bash
    npm install
    ```

2.  Preparar la base de datos (SQLite):
    ```bash
    npm run db:push
    ```

## Ejecución

### Desarrollo

Para ejecutar la aplicación en modo desarrollo (con recarga en caliente):

```bash
npm run dev
```

La aplicación estará disponible en `http://localhost:3000`.

### Producción

Para construir y ejecutar en producción:

```bash
npm run build
npm start
```

## Estructura del CSV

El archivo CSV debe contener las siguientes columnas:
- `event_start_date` (M/d/yyyy)
- `event_start_time` (e.g., 10:00 AM)
- `event_end_time` (e.g., 11:00 AM)
- `location_name`
- `event_name`
- `event_type_2`

## Tecnologías

- **Frontend**: React, Vite, TailwindCSS, Shadcn UI.
- **Backend**: Express, Multer.
- **Base de Datos**: SQLite (via Drizzle ORM).
- **Generación PPTX**: PptxGenJS.
