# Agent Guidelines - Culinary Wheel

This file contains persistent guidelines and development rules for AI coding assistants working on the **Culinary Wheel** application.

## Application Overview
**Culinary Wheel** is an interactive random food picker and local restaurant selector application.
- **Key Features:** Custom food lists, dietary restriction choices, Google Authentication, interactive spin-wheel animations, and restaurant suggestions.
- **Stack:** React 19 (Frontend), Express (Backend), Vite/Tailwind v4 (Bundler/Styling), Motion (Animations), and Firebase (Firestore and Auth for persistent user data).

---

## Architectural Rules

### 1. Full-Stack Setup (Vite + Express)
- The application runs as a full-stack container on port `3000`.
- **Scripts & Commands:**
  - `dev`: `tsx server.ts`
  - `build`: Builds client assets into `dist/` and compiles the Node.js backend to CJS using `esbuild` to avoid runtime ES Module relative import bugs.
  - `start`: Launches the compiled `dist/server.cjs` backend. Do not modify these scripts unless explicitly requested.

### 2. Firestore Security Rules
- Always use resilient map-access helper methods in `firestore.rules` (e.g., using `get('email', '')` or `get('isBanned', false)` instead of direct dot-notation properties that crash when unset).
- **Admin Authentication Rule:**
  ```javascript
  function isAdmin() {
    return isSignedIn() && (
      request.auth.token.get('email', '') == '3mbr1z0@gmail.com' ||
      exists(/databases/$(database)/documents/admins/$(request.auth.uid))
    );
  }
  ```

### 3. Styling & Icons
- **Utility CSS:** Strictly use **Tailwind CSS v4** utility classes for layout, typography, and styling.
- **Icons:** Retrieve all UI icons exclusively from `lucide-react`.

### 4. Animations
- **Motion:** Utilize `@motion/react` (transitioned package) or `motion` for physics-based elements, interactive spin animations, and list sorting transitions.
