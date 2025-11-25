FROM python:3.10-slim

WORKDIR /app

# Copy requirements first to leverage cache
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the rest of the application
COPY backend/ ./backend/
COPY website/ ./website/

# Set the working directory to where the app is
WORKDIR /app/backend

# Expose the port
EXPOSE 8000

# Run the application
CMD ["uvicorn", "app_fastapi:app", "--host", "0.0.0.0", "--port", "8000"]
