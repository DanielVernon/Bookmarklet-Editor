/**
 * DOM Utilities for Bookmarklets
 */

// Select single element
export const $ = (selector) => document.querySelector(selector);

// Select all elements as an Array (not NodeList)
export const $$ = (selector) => Array.from(document.querySelectorAll(selector));

// Wait for an element to appear in the DOM
export const waitForElement = (selector, timeout = 5000) => {
    return new Promise((resolve, reject) => {
        if ($(selector)) return resolve($(selector));

        const observer = new MutationObserver(() => {
            if ($(selector)) {
                observer.disconnect();
                resolve($(selector));
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        setTimeout(() => {
            observer.disconnect();
            reject(new Error(`Timeout waiting for element: ${selector}`));
        }, timeout);
    });
};
