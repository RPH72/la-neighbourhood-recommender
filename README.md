# Choose Your Life

**Choose Your Life** is an intelligent neighborhood recommendation engine designed to help users find their ideal living area in Los Angeles based on lifestyle preferences, budget, and infrastructure requirements.

## 🚀 Overview

This application uses a weighted recommendation algorithm to match users with neighborhoods. By analyzing real-time data from a **Parse API** backend, it evaluates metrics such as:

* **Infrastructure:** High-speed fiber coverage and 24/7 transport accessibility.
* **Lifestyle:** Urban density, noise levels, and local business variety.
* **Safety & Budget:** Crime rates and average monthly rent affordability.

## 🛠 Tech Stack

* **Frontend:** Angular (v20+) with Signals for reactive state management.
* **Backend:** Node.js Express server.
* **Database:** Parse Platform (Back4App).
* **Mapping:** Leaflet.js with interactive tiles.
* **Styling:** Tailwind CSS.

## ⚙️ Development Setup

### Prerequisites
* Node.js (Latest LTS version)
* Angular CLI

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/RPH72/la-neighbourhood-recommender.git
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Backend Configuration:**
    Create a .env file in the root directory and populate it with your credentials::
   ```env
   PARSE_APP_ID=your_app_id
   PARSE_MASTER_KEY=your_master_key
   PORT=3000
   NODE_ENV=development
   ```

## Running the Project
### Start the Backend server:
   ```bash
   npm run dev
   ```

### Start de Frontend development server:
   ```bash
   ng serve
   ```
Once the server is running, navigate to `http://localhost:4200/`.

## 🏗 Project Structure

* `src/app/components/results`: Handles the recommendation display and Leaflet map integration.
* `src/app/services`: Manages API communication and data signals.
* `backend/server.js`: Node.js logic for data normalization and recommendation scoring.