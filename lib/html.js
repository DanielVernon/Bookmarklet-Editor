/**
 * Generates Netscape Bookmark File HTML
 */

const HEADER = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
`;

const FOOTER = `</DL><p>`;

const generateEntry = (name, uri) => {
    return `        <DT><A HREF="${uri}">${name}</A>\n`;
};

const generateFolder = (name, items) => {
    let html = `    <DT><H3>${name}</H3>\n    <DL><p>\n`;
    html += items.join('');
    html += `    </DL><p>\n`;
    return html;
};

module.exports = {
    generateBookmarkletsHtml: (folders) => {
        let html = HEADER;
        for (const [folderName, items] of Object.entries(folders)) {
            const itemHtml = items.map(i => generateEntry(i.name, i.uri));
            html += generateFolder(folderName, itemHtml);
        }
        html += FOOTER;
        return html;
    },

    generateLoadersHtml: (loaders) => {
        // loaders: [{ name, uri }]
        let html = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<TITLE>Dev Loaders</TITLE>
<H1>Dev Loaders</H1>
<DL><p>
`;
        // Single folder for loaders
        const itemHtml = loaders.map(i => generateEntry(i.name, i.uri));
        html += generateFolder('Dev Loaders', itemHtml);
        html += FOOTER;
        return html;
    }
};
