/// <reference types="node" />
import { describe, it, expect, afterEach } from 'vitest';
import { execFileSync } from 'node:child_process';
import {
    cpSync,
    mkdtempSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { inflateRawSync } from 'node:zlib';

const ROOT_DIR = resolve(__dirname, '../..');
const SCRIPT_PATH = resolve(ROOT_DIR, 'scripts/package-edge.mjs');
const LOCALES_DIR = resolve(ROOT_DIR, 'public/_locales');

const parseZipEntries = (zipBuffer: Buffer) => {
    const entries: Array<{ name: string; method: number; data: Buffer }> = [];
    let offset = 0;

    while (offset + 30 <= zipBuffer.length) {
        const sig = zipBuffer.readUInt32LE(offset);
        if (sig !== 0x04034b50) break;

        const method = zipBuffer.readUInt16LE(offset + 8);
        const compressedSize = zipBuffer.readUInt32LE(offset + 18);
        const nameLength = zipBuffer.readUInt16LE(offset + 26);
        const extraLength = zipBuffer.readUInt16LE(offset + 28);

        const nameStart = offset + 30;
        const dataStart = nameStart + nameLength + extraLength;
        const name = zipBuffer.subarray(nameStart, nameStart + nameLength).toString('utf8');
        const payload = zipBuffer.subarray(dataStart, dataStart + compressedSize);
        const data = method === 8 ? inflateRawSync(payload) : payload;

        entries.push({ name, method, data });
        offset = dataStart + compressedSize;
    }

    return entries;
};

describe('package-edge.mjs e _locales', () => {
    const tempDirs: string[] = [];

    const createTempDist = (localeOverrides?: Record<string, { extName: string; extDescription: string }>) => {
        const dir = mkdtempSync(resolve(tmpdir(), 'aura-edge-pkg-'));
        tempDirs.push(dir);

        const distDir = resolve(dir, 'dist');
        mkdirSync(resolve(distDir, 'assets'), { recursive: true });
        writeFileSync(
            resolve(distDir, 'manifest.json'),
            JSON.stringify({
                manifest_version: 3,
                name: '__MSG_extName__',
                version: '2.1.0',
                description: '__MSG_extDescription__',
                default_locale: 'en',
                icons: { '16': 'icon16.png' },
                action: {
                    default_title: '__MSG_actionTitle__',
                    default_icon: { '16': 'icon16.png' },
                },
                background: { service_worker: 'assets/background.js', type: 'module' },
                options_ui: { page: 'options.html', open_in_tab: true },
                commands: {
                    'toggle-focus-mode': { description: '__MSG_toggleFocusCommand__' },
                },
                content_scripts: [
                    { matches: ['https://music.youtube.com/*'], js: ['assets/content.js'], css: ['assets/content.css'] },
                ],
            })
        );
        writeFileSync(resolve(distDir, 'icon16.png'), 'png');
        writeFileSync(resolve(distDir, 'options.html'), '<html></html>');
        writeFileSync(resolve(distDir, 'assets/background.js'), '// bg');
        writeFileSync(resolve(distDir, 'assets/content.js'), '// cs');
        writeFileSync(resolve(distDir, 'assets/content.css'), '/* css */');

        cpSync(LOCALES_DIR, resolve(distDir, '_locales'), { recursive: true });

        if (localeOverrides) {
            for (const [locale, values] of Object.entries(localeOverrides)) {
                const msgPath = resolve(distDir, '_locales', locale, 'messages.json');
                const current = JSON.parse(readFileSync(msgPath, 'utf8'));
                current.extName.message = values.extName;
                current.extDescription.message = values.extDescription;
                writeFileSync(msgPath, JSON.stringify(current, null, 4));
            }
        }

        return { dir, distDir, outZip: resolve(dir, 'out.zip') };
    };

    afterEach(() => {
        while (tempDirs.length > 0) {
            const dir = tempDirs.pop();
            if (dir) rmSync(dir, { recursive: true, force: true });
        }
    });

    it('mantém todos os _locales reais dentro dos limites da Microsoft Edge Add-ons', () => {
        const locales = readdirSync(LOCALES_DIR).sort();
        expect(locales).toEqual(['en', 'es', 'pt_BR', 'zh_CN']);

        for (const locale of locales) {
            const messages = JSON.parse(readFileSync(resolve(LOCALES_DIR, locale, 'messages.json'), 'utf8'));
            const name = String(messages.extName?.message ?? '').trim();
            const desc = String(messages.extDescription?.message ?? '').trim();

            expect(name.length).toBeGreaterThan(0);
            expect(name.length).toBeLessThanOrEqual(45);
            expect(/\p{Extended_Pictographic}/u.test(name)).toBe(false);
            expect(desc.length).toBeGreaterThan(0);
            expect(desc.length).toBeLessThanOrEqual(132);
        }
    });

    it('gera um ZIP válido com caminhos POSIX (/) e manifest íntegro', () => {
        const { distDir, outZip } = createTempDist();
        const stdout = execFileSync(process.execPath, [SCRIPT_PATH, '--dist', distDir, '--out', outZip], {
            encoding: 'utf8',
        });

        expect(stdout).toContain('Validação Edge Add-ons OK');
        const zipBuffer = readFileSync(outZip);
        expect(zipBuffer.readUInt32LE(0)).toBe(0x04034b50);

        const entries = parseZipEntries(zipBuffer);
        const names = entries.map((e) => e.name);
        expect(names.every((n) => !n.includes('\\'))).toBe(true);
        expect(names).toContain('manifest.json');
        expect(names).toContain('_locales/es/messages.json');
        expect(names).toContain('_locales/zh_CN/messages.json');

        const manifestEntry = entries.find((e) => e.name === 'manifest.json');
        expect(JSON.parse(manifestEntry!.data.toString('utf8')).version).toBe('2.1.0');
    });

    it('falha quando extName excede 45 caracteres, contém emoji ou falta arquivo do manifest', () => {
        const longName = createTempDist({
            en: {
                extName: 'A'.repeat(46),
                extDescription: 'Valid description.',
            },
        });
        expect(() =>
            execFileSync(process.execPath, [SCRIPT_PATH, '--dist', longName.distDir, '--validate-only'], {
                stdio: 'pipe',
            })
        ).toThrow();

        const emojiName = createTempDist({
            en: {
                extName: 'Aura 🎵 for YouTube Music',
                extDescription: 'Valid description.',
            },
        });
        expect(() =>
            execFileSync(process.execPath, [SCRIPT_PATH, '--dist', emojiName.distDir, '--validate-only'], {
                stdio: 'pipe',
            })
        ).toThrow();

        const longDesc = createTempDist({
            es: {
                extName: 'Aura for YouTube Music',
                extDescription: 'D'.repeat(133),
            },
        });
        expect(() =>
            execFileSync(process.execPath, [SCRIPT_PATH, '--dist', longDesc.distDir, '--validate-only'], {
                stdio: 'pipe',
            })
        ).toThrow();

        const missingIcon = createTempDist();
        rmSync(resolve(missingIcon.distDir, 'icon16.png'));
        expect(() =>
            execFileSync(process.execPath, [SCRIPT_PATH, '--dist', missingIcon.distDir, '--validate-only'], {
                stdio: 'pipe',
            })
        ).toThrow();

        const forbiddenMap = createTempDist();
        writeFileSync(resolve(forbiddenMap.distDir, 'assets/content.js.map'), '{}');
        expect(() =>
            execFileSync(process.execPath, [SCRIPT_PATH, '--dist', forbiddenMap.distDir, '--validate-only'], {
                stdio: 'pipe',
            })
        ).toThrow();
    });
});
