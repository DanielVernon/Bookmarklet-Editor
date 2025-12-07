/**
 * Network Utilities for Bookmarklets
 */

/**
 * Fetch wrapper that handles JSON responses and errors.
 * Note: Bookmarks inherently send cookies for the current domain.
 */
export const fetchWithCookies = async (url, options = {}) => {
    const defaultOptions = {
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
            // 'X-Requested-With': 'XMLHttpRequest' // Sometimes needed for APIs
        },
        ...options
    };

    try {
        const response = await fetch(url, defaultOptions);

        if (!response.ok) {
            throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
        }

        // Attempt to parse JSON, fallback to text if failed
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
            return await response.json();
        }
        return await response.text();

    } catch (error) {
        console.error('Bookmarklet Fetch Error:', error);
        throw error;
    }
};
