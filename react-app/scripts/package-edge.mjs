/**
 * Valida dist/ contra os limites da Microsoft Edge Add-ons Store e gera o .zip
 * pronto para upload no Microsoft Partner Center.
 */
import {
    existsSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    statSync,
    writeFileSync,
} from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateRawSync } from 'node:zlib';

const MAX_NAME_LENGTH = 45;
const MAX_DESCRIPTION_LENGTH = 132;
const EMOJI_REGEX = /\p{Extended_Pictographic}/u;
const FORBIDDEN_BASENAMES = new Set(['.DS_Store', 'Thumbs.db', 'desktop.ini']);

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const parseArgs = (argv) => {
    let distDir = resolve(root, 'dist');
    let outFile = null;
    let validateOnly = false;

    for (let i = 0; i < argv.length; i += 1) {
        const arg = argv[i];
        if (arg === '--dist' && argv[i + 1]) {
            distDir = resolve(argv[i + 1]);
            i += 1;
        } else if (arg === '--out' && argv[i + 1]) {
            outFile = resolve(argv[i + 1]);
            i += 1;
        } else if (arg === '--validate-only') {
            validateOnly = true;
        }
    }

    return { distDir, outFile, validateOnly };
};

const crcTable = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i += 1) {
        let c = i;
        for (let j = 0; j < 8; j += 1) {
            c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        }
        table[i] = c >>> 0;
    }
    return table;
})();

const crc32 = (buffer) => {
    let c = 0xffffffff;
    for (let i = 0; i < buffer.length; i += 1) {
        c = crcTable[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
};

const toDosDateTime = (date) => {
    const year = Math.max(1980, date.getFullYear()) - 1980;
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const seconds = Math.floor(date.getSeconds() / 2);

    const dosTime = (hours << 11) | (minutes << 5) | seconds;
    const dosDate = (year << 9) | (month << 5) | day;
    return { dosTime, dosDate };
};

const createZipBuffer = (entries) => {
    const localParts = [];
    const centralParts = [];
    let offset = 0;
    const { dosTime, dosDate } = toDosDateTime(new Date());

    for (const entry of entries) {
        const nameBuf = Buffer.from(entry.name, 'utf8');
        const raw = entry.data;
        const compressed = deflateRawSync(raw, { level: 9 });
        const useDeflate = compressed.length < raw.length;
        const payload = useDeflate ? compressed : raw;
        const method = useDeflate ? 8 : 0;
        const crc = crc32(raw);

        const localHeader = Buffer.alloc(30);
        localHeader.writeUInt32LE(0x04034b50, 0);
        localHeader.writeUInt16LE(20, 4);
        localHeader.writeUInt16LE(0x0800, 6);
        localHeader.writeUInt16LE(method, 8);
        localHeader.writeUInt16LE(dosTime, 10);
        localHeader.writeUInt16LE(dosDate, 12);
        localHeader.writeUInt32LE(crc, 14);
        localHeader.writeUInt32LE(payload.length, 18);
        localHeader.writeUInt32LE(raw.length, 22);
        localHeader.writeUInt16LE(nameBuf.length, 26);
        localHeader.writeUInt16LE(0, 28);

        localParts.push(localHeader, nameBuf, payload);

        const centralHeader = Buffer.alloc(46);
        centralHeader.writeUInt32LE(0x02014b50, 0);
        centralHeader.writeUInt16LE(0x031e, 4);
        centralHeader.writeUInt16LE(20, 6);
        centralHeader.writeUInt16LE(0x0800, 8);
        centralHeader.writeUInt16LE(method, 10);
        centralHeader.writeUInt16LE(dosTime, 12);
        centralHeader.writeUInt16LE(dosDate, 14);
        centralHeader.writeUInt32LE(crc, 16);
        centralHeader.writeUInt32LE(payload.length, 20);
        centralHeader.writeUInt32LE(raw.length, 24);
        centralHeader.writeUInt16LE(nameBuf.length, 28);
        centralHeader.writeUInt16LE(0, 30);
        centralHeader.writeUInt16LE(0, 32);
        centralHeader.writeUInt16LE(0, 34);
        centralHeader.writeUInt16LE(0, 36);
        centralHeader.writeUInt32LE(0, 38);
        centralHeader.writeUInt32LE(offset, 42);

        centralParts.push(centralHeader, nameBuf);
        offset += localHeader.length + nameBuf.length + payload.length;
    }

    const centralDir = Buffer.concat(centralParts);
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0);
    eocd.writeUInt16LE(0, 4);
    eocd.writeUInt16LE(0, 6);
    eocd.writeUInt16LE(entries.length, 8);
    eocd.writeUInt16LE(entries.length, 10);
    eocd.writeUInt32LE(centralDir.length, 12);
    eocd.writeUInt32LE(offset, 16);
    eocd.writeUInt16LE(0, 20);

    return Buffer.concat([...localParts, centralDir, eocd]);
};

const collectFiles = (dir, baseDir = dir) => {
    const files = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const fullPath = resolve(dir, entry.name);
        if (entry.isDirectory()) {
            files.push(...collectFiles(fullPath, baseDir));
        } else if (entry.isFile()) {
            const relPath = relative(baseDir, fullPath).replaceAll('\\', '/');
            files.push({ fullPath, relPath, basename: entry.name });
        }
    }
    files.sort((a, b) => a.relPath.localeCompare(b.relPath));
    return files;
};

const collectMsgPlaceholders = (value, out = new Set()) => {
    if (typeof value === 'string') {
        for (const match of value.matchAll(/__MSG_([A-Za-z0-9_@]+)__/g)) {
            out.add(match[1]);
        }
    } else if (Array.isArray(value)) {
        for (const item of value) {
            collectMsgPlaceholders(item, out);
        }
    } else if (value && typeof value === 'object') {
        for (const v of Object.values(value)) {
            collectMsgPlaceholders(v, out);
        }
    }
    return out;
};

const validateDist = (distDir) => {
    const errors = [];

    if (!existsSync(distDir) || !statSync(distDir).isDirectory()) {
        throw new Error(`Diretório não encontrado: ${distDir}`);
    }

    const manifestPath = resolve(distDir, 'manifest.json');
    if (!existsSync(manifestPath)) {
        throw new Error('manifest.json não encontrado em dist/.');
    }

    let manifest;
    try {
        manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    } catch (error) {
        throw new Error(`manifest.json inválido: ${error instanceof Error ? error.message : String(error)}`);
    }

    if (manifest.manifest_version !== 3) {
        errors.push(`manifest_version deve ser 3 (encontrado: ${String(manifest.manifest_version)})`);
    }
    if (typeof manifest.version !== 'string' || !manifest.version.trim()) {
        errors.push('manifest.version ausente ou vazio');
    }
    if (typeof manifest.default_locale !== 'string' || !manifest.default_locale.trim()) {
        errors.push('manifest.default_locale ausente ou vazio');
    }

    const referencedPaths = new Set();
    for (const iconPath of Object.values(manifest.icons ?? {})) {
        if (typeof iconPath === 'string') referencedPaths.add(iconPath);
    }
    for (const iconPath of Object.values(manifest.action?.default_icon ?? {})) {
        if (typeof iconPath === 'string') referencedPaths.add(iconPath);
    }
    if (typeof manifest.background?.service_worker === 'string') {
        referencedPaths.add(manifest.background.service_worker);
    }
    if (typeof manifest.options_ui?.page === 'string') {
        referencedPaths.add(manifest.options_ui.page);
    }
    for (const cs of manifest.content_scripts ?? []) {
        for (const filePath of cs.js ?? []) referencedPaths.add(filePath);
        for (const filePath of cs.css ?? []) referencedPaths.add(filePath);
    }

    for (const relPath of referencedPaths) {
        const cleanRel = relPath.replace(/^\/+/, '');
        if (!existsSync(resolve(distDir, cleanRel))) {
            errors.push(`Arquivo referenciado no manifest.json ausente: ${cleanRel}`);
        }
    }

    const files = collectFiles(distDir);
    for (const file of files) {
        if (
            file.relPath.endsWith('.map') ||
            file.relPath.endsWith('.zip') ||
            FORBIDDEN_BASENAMES.has(file.basename)
        ) {
            errors.push(`Arquivo proibido no pacote: ${file.relPath}`);
        }
    }

    const localesDir = resolve(distDir, '_locales');
    const localeReports = [];
    if (!existsSync(localesDir)) {
        errors.push('Diretório _locales/ ausente em dist/.');
    } else {
        const placeholders = collectMsgPlaceholders(manifest);
        const localeDirs = readdirSync(localesDir, { withFileTypes: true })
            .filter((d) => d.isDirectory())
            .map((d) => d.name)
            .sort();

        if (manifest.default_locale && !localeDirs.includes(manifest.default_locale)) {
            errors.push(`default_locale "${manifest.default_locale}" não encontrado em _locales/`);
        }

        for (const locale of localeDirs) {
            const msgPath = resolve(localesDir, locale, 'messages.json');
            if (!existsSync(msgPath)) {
                errors.push(`_locales/${locale}/messages.json ausente`);
                continue;
            }

            let messages;
            try {
                messages = JSON.parse(readFileSync(msgPath, 'utf8'));
            } catch (error) {
                errors.push(`_locales/${locale}/messages.json inválido: ${error instanceof Error ? error.message : String(error)}`);
                continue;
            }

            for (const key of placeholders) {
                const msg = messages?.[key]?.message;
                if (typeof msg !== 'string' || !msg.trim()) {
                    errors.push(`_locales/${locale}: chave obrigatória "${key}" ausente ou vazia`);
                }
            }

            const extName = messages?.extName?.message?.trim() ?? '';
            const extDesc = messages?.extDescription?.message?.trim() ?? '';

            if (!extName || extName.length > MAX_NAME_LENGTH) {
                errors.push(
                    `_locales/${locale}: extName deve ter entre 1 e ${MAX_NAME_LENGTH} caracteres (atual: ${extName.length})`
                );
            }
            if (EMOJI_REGEX.test(extName)) {
                errors.push(`_locales/${locale}: extName não pode conter emojis`);
            }
            if (!extDesc || extDesc.length > MAX_DESCRIPTION_LENGTH) {
                errors.push(
                    `_locales/${locale}: extDescription deve ter entre 1 e ${MAX_DESCRIPTION_LENGTH} caracteres (atual: ${extDesc.length})`
                );
            }

            localeReports.push({
                locale,
                nameLen: extName.length,
                descLen: extDesc.length,
            });
        }
    }

    if (errors.length > 0) {
        throw new Error(`Falha na validação do pacote Edge:\n- ${errors.join('\n- ')}`);
    }

    return { manifest, files, localeReports };
};

const { distDir, outFile, validateOnly } = parseArgs(process.argv.slice(2));
const { manifest, files, localeReports } = validateDist(distDir);

console.log(`Validação Edge Add-ons OK (v${manifest.version}, ${files.length} arquivos):`);
for (const report of localeReports) {
    console.log(
        `  - ${report.locale}: extName ${report.nameLen}/${MAX_NAME_LENGTH} | extDescription ${report.descLen}/${MAX_DESCRIPTION_LENGTH}`
    );
}

if (!validateOnly) {
    const targetZip =
        outFile ?? resolve(root, `aura-for-youtube-music-v${manifest.version}-edge.zip`);
    mkdirSync(dirname(targetZip), { recursive: true });
    const entries = files.map((file) => ({
        name: file.relPath,
        data: readFileSync(file.fullPath),
    }));
    const zipBuffer = createZipBuffer(entries);
    writeFileSync(targetZip, zipBuffer);
    console.log(`Pacote gerado: ${targetZip} (${(zipBuffer.length / 1024).toFixed(1)} KB)`);
}
