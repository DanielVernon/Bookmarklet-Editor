# Bookmarklet Development Framework

A lightweight, robust environment for building, testing, and managing Chrome bookmarklets.

## Features
- **Real-Time Sync**: Changes to your code are instantly pushed to your Chrome Bookmarks bar via a local Extension.
- **No Caching/CSP Issues**: Bypasses "Content Security Policy" and "Mixed Content" errors by updating the actual bookmark in the browser.
- **Modular Architecture**: Write bookmarklets as self-contained modules with standard imports.

## Installation

1.  **Install Dependencies**:
    ```bash
    npm install
    ```

2.  **Setup the Chrome Extension (One-Time)**:
    - Open Chrome and go to `chrome://extensions`.
    - Enable **Developer mode** (top right toggle).
    - Click **Load unpacked**.
    - Select the `src/extension` folder inside this project.
    - *Result*: A "Bookmarklet Dev Sync" extension is added.

## Development Workflow

1.  **Start the Dev Server**:
    ```bash
    npm run dev
    ```
    This starts a local WebSocket server to communicate with the Chrome Extension.

2.  **Edit & Auto-Sync**:
    - Open any file in `src/bookmarklets/` (e.g., `demo.js`).
    - Make a change and **Save**.
    - Look at your Chrome Bookmarks Bar: A folder named **"Dev Bookmarklets"** will appear (or update).
    - The bookmark inside is instantly updated with your new code.
    - Click it to run!

## Production Build

To share your bookmarklets with others:

1.  Run the build command:
    ```bash
    npm run build
    ```
2.  Open the `outputs/` folder:
    - `bookmarklets.html`: A Netscape-format bookmarks file. You can import this into any browser to install all bookmarklets at once.
    - `*.txt`: The raw code for each individual bookmarklet (useful for copy-pasting).

## Creating a New Bookmarklet

1.  Create a file in `src/bookmarklets/` (e.g., `cool-tool.js`).
2.  Paste the template:
    ```javascript
    import { createModal } from '../utils/ui.js';

    export default {
        name: "Cool Tool",
        folder: "My Tools",
        output: true, // Set to false to hide from production build
        main: async function() {
            // Your code here
            createModal("It works!");
        }
    };
    ```
3.  Save the file. It will automatically syn to your bookmarks bar!
