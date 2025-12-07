// Configuration
const WS_URL = 'ws://localhost:8080';
const ROOT_FOLDER_NAME = 'Dev Bookmarklets';

let ws;
let keepAliveInterval;

const connect = () => {
    console.log('Connecting to Build Server...');
    ws = new WebSocket(WS_URL);

    ws.onopen = () => {
        console.log('Connected to Build Server');
        // Keep-Alive: Send a ping every 20s to prevent Service Worker from idling
        if (keepAliveInterval) clearInterval(keepAliveInterval);
        keepAliveInterval = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({ type: 'PING' }));
            }
        }, 20000);
    };

    ws.onmessage = async (event) => {
        try {
            const message = JSON.parse(event.data);
            if (message.type === 'UPDATE') {
                await handleUpdate(message.payload);
            } else if (message.type === 'SYNC_ALL') {
                await handleSyncAll(message.payload);
            }
        } catch (e) {
            console.error('Error handling message:', e);
        }
    };

    ws.onclose = () => {
        console.log('Disconnected. Retrying in 3s...');
        if (keepAliveInterval) clearInterval(keepAliveInterval);
        setTimeout(connect, 3000);
    };

    ws.onerror = (err) => {
        console.error('WebSocket error:', err);
        ws.close();
    };
};

// --- Bookmark Logic ---

const getOrCreateRoot = async () => {
    const results = await chrome.bookmarks.search({ title: ROOT_FOLDER_NAME });
    const existing = results.find(n => !n.url);
    if (existing) return existing.id;
    const created = await chrome.bookmarks.create({ parentId: '1', title: ROOT_FOLDER_NAME });
    return created.id;
};

const getOrCreateFolder = async (parentId, folderName) => {
    if (!folderName || folderName === 'Uncategorized') return parentId;
    const children = await chrome.bookmarks.getChildren(parentId);
    const existing = children.find(c => c.title === folderName && !c.url);
    if (existing) return existing.id;
    const created = await chrome.bookmarks.create({ parentId: parentId, title: folderName });
    return created.id;
};

const handleSyncAll = async (targetBookmarklets) => {
    console.log('Syncing all...', targetBookmarklets.length, 'items');
    const rootId = await getOrCreateRoot();

    // 1. Map current state (1 level deep)
    const rootChildren = await chrome.bookmarks.getChildren(rootId);
    let existingBookmarks = [];

    for (const c of rootChildren) {
        if (c.url) {
            existingBookmarks.push({ node: c, folderName: '' });
        } else {
            const subChildren = await chrome.bookmarks.getChildren(c.id);
            for (const sc of subChildren) {
                if (sc.url) {
                    existingBookmarks.push({ node: sc, folderName: c.title });
                }
            }
        }
    }

    // 2. Sync Logic
    const processedIds = new Set();

    for (const target of targetBookmarklets) {
        const targetFolder = target.folder || '';

        // Match by Name
        const match = existingBookmarks.find(eb => eb.node.title === target.name);

        if (match) {
            const bookmarkId = match.node.id;
            processedIds.add(bookmarkId);

            // Check changes
            if (match.node.url !== target.uri) {
                await chrome.bookmarks.update(bookmarkId, { url: target.uri });
            }

            if (match.folderName !== targetFolder) {
                const newParentId = await getOrCreateFolder(rootId, targetFolder);
                await chrome.bookmarks.move(bookmarkId, { parentId: newParentId });
            }
        } else {
            // Create
            const parentId = await getOrCreateFolder(rootId, targetFolder);
            await chrome.bookmarks.create({
                parentId: parentId,
                title: target.name,
                url: target.uri
            });
        }
    }

    // 3. Cleanup Orphans
    for (const eb of existingBookmarks) {
        if (!processedIds.has(eb.node.id)) {
            console.log(`Removing orphan: ${eb.node.title}`);
            await chrome.bookmarks.remove(eb.node.id);
        }
    }

    // 4. Cleanup Empty Folders
    const finalRootChildren = await chrome.bookmarks.getChildren(rootId);
    for (const child of finalRootChildren) {
        if (!child.url) { // It is a folder
            const grandChildren = await chrome.bookmarks.getChildren(child.id);
            if (grandChildren.length === 0) {
                console.log(`Removing empty folder: ${child.title}`);
                await chrome.bookmarks.remove(child.id);
            }
        }
    }
};

const handleUpdate = async (bookmarklet) => {
    // Fallback for single updates, though broadcostSync usually triggers SYNC_ALL
    await handleSyncAll([bookmarklet]);
};

// Start
connect();
