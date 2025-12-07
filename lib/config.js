const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

const extractConfig = async (filePath) => {
    // [FIX] Unique temp file to prevent race conditions/locking
    const uniqueId = Math.random().toString(36).substring(7);
    const tempFile = `outputs/.temp_${path.basename(filePath)}_${uniqueId}.js`;

    try {
        await esbuild.build({
            entryPoints: [filePath],
            bundle: true,
            format: 'cjs',
            platform: 'node',
            outfile: tempFile,
            logLevel: 'silent'
        });

        // Use deleteCache logic if needed, but for unique files require is separate usually. 
        // Actually, require caches by filename. If filename is unique, cache is not hit. Good.
        const script = require(path.resolve(tempFile));

        // Clean up
        try { fs.unlinkSync(tempFile); } catch (e) { }

        const config = script.default || script.config;
        if (!config) {
            console.warn(`Skipping ${filePath}: No default export found.`);
            return null;
        }
        return { ...config, entryPath: filePath, id: path.basename(filePath, '.js') };

    } catch (e) {
        // console.error(`Failed to extract config from ${filePath}`, e.message);
        // Silent fail is better for partial writes during typing
        try { fs.unlinkSync(tempFile); } catch (e) { }
        return null;
    }
};

const getAllConfigs = async (srcDir) => {
    if (!fs.existsSync(srcDir)) return [];

    const files = fs.readdirSync(srcDir).filter(f => f.endsWith('.js'));
    const configs = [];
    for (const file of files) {
        const cfg = await extractConfig(path.join(srcDir, file));
        if (cfg) configs.push(cfg);
    }
    return configs;
};

module.exports = {
    getAllConfigs
};
