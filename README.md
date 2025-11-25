# PhishCheck - Phishing URL Detector

This project contains a machine learning-based phishing URL detector. It can be used as a standalone website or as a browser extension (legacy).

## Project Structure

- `backend/`: Contains the FastAPI backend and the Machine Learning model.
- `website/`: Contains the frontend code (HTML, CSS, JS) for the web interface.
- `extension/`: Contains the browser extension code.

## How to Run the Website

1.  **Install Dependencies**:
    Navigate to the `backend` directory and install the required Python packages:
    ```bash
    cd backend
    pip install -r requirements.txt
    ```

2.  **Run the Server**:
    Start the FastAPI server:
    ```bash
    uvicorn app_fastapi:app --reload
    ```

3.  **Access the Website**:
    Open your browser and go to:
    [http://localhost:8000](http://localhost:8000)

## Features

- **Real-time Analysis**: Checks URLs using a trained Machine Learning model.
- **Google Safe Browsing**: Integrates with Google's Safe Browsing API for additional security (requires API key in `.env`).
- **Detailed Report**: Shows the probability of phishing and the features used for detection.
