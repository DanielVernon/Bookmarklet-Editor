import { $ } from '../utilities/dom.js';
import { createModal } from '../utilities/ui.js';
import { fetchWithCookies } from '../utilities/net.js';

export default {
    name: 'Example Bookmarklet',
    folder: '',
    output: true,
    main: async function () {
        console.log('Bookmarklet loaded!');

        const title = $('title') ? $('title').innerText : 'No Title';
        const headingCount = document.querySelectorAll('h1, h2, h3').length;

        createModal(` 
            <h1>Bookmarklet Active</h1>
            <p>Page Title: <strong>${title}</strong></p>
            <p>Headings Found: <strong>${headingCount}</strong></p>
            <div style="margin-top: 15px;">
            <button id="bm-action-btn" style="padding: 8px 16px; cursor: pointer;">
                Run Network Test
            </button>
            </div>
        `);

        $('#bm-action-btn').onclick = async () => {
            try {
                const result = await fetchWithCookies(window.location.href);
                alert(`Network request successful! Length: ${result.length}`);
            } catch (e) {
                alert('Network request failed: ' + e.message);
            }
        };
    }
};
