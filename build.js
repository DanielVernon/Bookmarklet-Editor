const esbuild = require('esbuild');
const fs = require('fs');
const { getAllConfigs } = require('./lib/config');
const { generateBookmarkletsHtml } = require('./lib/html');
const { WebSocketServer } = require('ws');

// Constants
const outputsFolder = 'outputs';
const SRC_DIR = 'src/bookmarklets';
const WS_PORT = 8080;

if (!fs.existsSync(outputsFolder)) fs.mkdirSync(outputsFolder);

const createBookmarkletUri = (code) => `javascript:${encodeURI(code).replace(/#/g, '%23')}`;

/**
 * Builds a single bookmarklet code string (IIFE)
 */
const compileBookmarklet = async (config, minify = true) => {
    // [FIX] Use unique temp file to avoid race conditions during rapid reloads
    const uniqueId = Math.random().toString(36).substring(7);
    const tempEntry = `${outputsFolder}/.entry_${config.id}_${uniqueId}.js`;
    // Wrapper to execute config.main()
    const entryCode = `import config from '../${config.entryPath.replace(/\\/g, '/')}'; config.main();`;

    fs.writeFileSync(tempEntry, entryCode);

    try {
        const result = await esbuild.build({
            entryPoints: [tempEntry],
            bundle: true,
            minify: minify,
            write: false,
            format: 'iife',
        });

        let code = result.outputFiles[0].text.trim();
        if (code.endsWith(';')) code = code.slice(0, -1);

        try { fs.unlinkSync(tempEntry); } catch (e) { }
        return code;
    } catch (e) {
        console.error(`Build failed for ${config.id}`, e.message);
        try { fs.unlinkSync(tempEntry); } catch (e) { }
        throw e;
    }
};

/**
 * Production Build
 */
const buildAll = async () => {
    if (!fs.existsSync(outputsFolder)) fs.mkdirSync(outputsFolder);

    // Cleanup old files first?
    try {
        const existingFiles = fs.readdirSync(outputsFolder);
        for (const f of existingFiles) fs.unlinkSync(`${outputsFolder}/${f}`);
    } catch (e) { }

    const configs = await getAllConfigs(SRC_DIR);
    const folders = {};

    for (const bm of configs) {
        if (!bm.output) continue;
        console.log(`Building: ${bm.name}...`);

        const code = await compileBookmarklet(bm, true);
        const uri = createBookmarkletUri(code);

        fs.writeFileSync(`${outputsFolder}/${bm.id}.txt`, uri);

        const folder = bm.folder || 'Uncategorized';
        if (!folders[folder]) folders[folder] = [];
        folders[folder].push({ name: bm.name, uri: uri });
    }

    const html = generateBookmarkletsHtml(folders);
    fs.writeFileSync(`${outputsFolder}/bookmarklets.html`, html);
    console.log(`\n[SUCCESS] Production build complete. See ${outputsFolder}/bookmarklets.html`);
};

/**
 * Development Mode (WebSocket Sync)
 */
const runDev = async () => {
    let clients = [];
    let bookmarkletContexts = new Map(); // Map<id, context>
    const wss = new WebSocketServer({ port: WS_PORT });

    console.log(`[DEV] WebSocket Server running on port ${WS_PORT}`);

    wss.on('connection', async (ws) => {
        console.log('[DEV] Extension connected.');
        clients.push(ws);
        ws.on('close', () => clients = clients.filter(c => c !== ws));

        // Immediate Sync
        await broadcastSync();
    });

    const broadcastSync = async () => {
        const configs = await getAllConfigs(SRC_DIR);
        const allBookmarklets = [];
        const folders = {}; // For HTML generation

        for (const bm of configs) {
            try {
                const code = await compileBookmarklet(bm, true);
                const uri = createBookmarkletUri(code);

                // [REQ] Write raw output to file even in dev
                fs.writeFileSync(`${outputsFolder}/${bm.id}.txt`, uri);

                allBookmarklets.push({
                    name: bm.name,
                    folder: bm.folder,
                    uri: uri
                });

                // Group for HTML
                if (bm.output !== false) {
                    const folder = bm.folder || 'Uncategorized';
                    if (!folders[folder]) folders[folder] = [];
                    folders[folder].push({ name: bm.name, uri: uri });
                }

            } catch (e) {
                console.error(`Skipping ${bm.name} due to error.`);
            }
        }

        // [REQ] Generate HTML in dev so outputs folder is valid
        const html = generateBookmarkletsHtml(folders);
        fs.writeFileSync(`${outputsFolder}/bookmarklets.html`, html);

        const msg = JSON.stringify({ type: 'SYNC_ALL', payload: allBookmarklets });
        clients.forEach(c => { if (c.readyState === 1) c.send(msg); });
    };

    const startWatchers = async () => {
        // Close existing contexts
        for (const ctx of bookmarkletContexts.values()) await ctx.dispose();
        bookmarkletContexts.clear();

        const configs = await getAllConfigs(SRC_DIR);

        for (const bm of configs) {
            const tempEntry = `${outputsFolder}/.dev_entry_${bm.id}.js`;
            const entryCode = `import config from '../${bm.entryPath.replace(/\\/g, '/')}'; config.main();`;
            fs.writeFileSync(tempEntry, entryCode);

            const ctx = await esbuild.context({
                entryPoints: [tempEntry],
                bundle: true,
                minify: true,
                outfile: `${outputsFolder}/${bm.id}.js`,
                write: false,
                format: 'iife',
                plugins: [{
                    name: 'broadcaster',
                    setup(build) {
                        build.onEnd(async () => {
                            // On specific file change, we could just UPDATE that one,
                            // But usually triggering a SYNC_ALL is safer for renames, though slightly heavier.
                            // Let's stick to full sync to ensure consistency.
                            console.log(`[UPDATED] ${bm.name}`);
                            await broadcastSync();
                        });
                    }
                }]
            });

            await ctx.watch();
            bookmarkletContexts.set(bm.id, ctx);
        }
    };

    // Directory Watcher (Renames/Adds/Deletes)
    let pendingScan = null;
    fs.watch(SRC_DIR, (eventType, filename) => {
        if (!filename || !filename.endsWith('.js')) return;

        console.log(`[FILE CHANGE] ${filename} (${eventType})`);

        // Debounce
        if (pendingScan) clearTimeout(pendingScan);
        pendingScan = setTimeout(async () => {
            console.log('[DEV] Re-scanning and restarting watchers...');
            await startWatchers();
            await broadcastSync();
        }, 500);
    });

    // Initial Start
    await startWatchers();
    console.log('[DEV] Ready. Watching src/bookmarklets...');
};

const mode = process.argv[2] || 'build';
if (mode === 'build') {
    buildAll();
} else if (mode === 'dev') {
    runDev();
}