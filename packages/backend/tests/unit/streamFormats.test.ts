import { describe, it, expect, vi, afterEach } from 'vitest';

const mockEnv = vi.hoisted(() => ({
  DEBUG: false,
  CACHE_ENABLED: false,
  CACHE_TTL_MS: 21600000,
  MAX_CACHE_ENTRIES: 300,
  IPTV_ORG_CACHE_TTL_MS: 21600000,
  M3U_CACHE_TTL_MS: 21600000,
  DATA_MEMORY_TTL_MS: 300000,
  UPDATE_INTERVAL_MS: 14400000,
  SQLITE_PATH: null,
  ADDON_NAME: 'TestAddon',
  ADDON_DESCRIPTION: 'Test description',
  ADDON_LOGO_URL: '',
  ADDON_BACKGROUND_URL: '',
  EPG_NATIVE_ENABLED: true,
  EPG_NATIVE_DAYS: 2,
  XTREAM_BOTH_FORMATS: true,
}));
vi.mock('../../src/config/env', () => ({ default: mockEnv, repoRoot: '/tmp' }));
vi.mock('../../src/utils/sqliteCache', () => ({
  init: vi.fn(), get: vi.fn(() => null), set: vi.fn(), setRaw: vi.fn(),
  getRaw: vi.fn(() => null), del: vi.fn(), close: vi.fn(),
}));
vi.mock('../../src/providers/xtreamProvider', () => ({ fetchData: vi.fn() }));
vi.mock('../../src/providers/iptvOrgProvider', () => ({ fetchData: vi.fn() }));
vi.mock('../../src/providers/m3uProvider', () => ({ fetchData: vi.fn() }));
vi.mock('../../src/utils/logger', () => ({
  makeLogger: () => ({ debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() }),
}));

import { M3UEPGAddon } from '../../src/addon/M3UEPGAddon';
import { makeM3uConfig } from '../helpers/makeConfig';

function addonWith(url: string) {
  const addon = new M3UEPGAddon(makeM3uConfig({}));
  const channel = { id: 'xc_1', name: 'News', url, attributes: {} };
  addon.channels = [channel];
  addon.channelMap = new Map([[channel.id, channel]]);
  return addon;
}

afterEach(() => {
  mockEnv.XTREAM_BOTH_FORMATS = true;
});

describe('XTREAM_BOTH_FORMATS', () => {
  it('adds HLS after an MPEG-TS Xtream stream', async () => {
    const streams: any[] = await addonWith('http://panel.tv/live/u/p/42.ts').getStreams('xc_1');
    expect(streams.map((s) => [s.url, s.description])).toEqual([
      ['http://panel.tv/live/u/p/42.ts', 'MPEG-TS'],
      ['http://panel.tv/live/u/p/42.m3u8', 'HLS (browser)'],
    ]);
  });

  it('adds MPEG-TS after an HLS Xtream stream', async () => {
    const streams: any[] = await addonWith('http://panel.tv/live/u/p/42.m3u8').getStreams('xc_1');
    expect(streams.map((s) => s.url)).toEqual(['http://panel.tv/live/u/p/42.m3u8', 'http://panel.tv/live/u/p/42.ts']);
  });

  it('leaves other links and the default behaviour unchanged', async () => {
    const other: any[] = await addonWith('http://cdn.tv/playlist/news.m3u8').getStreams('xc_1');
    expect(other.map((s) => s.url)).toEqual(['http://cdn.tv/playlist/news.m3u8']);
    mockEnv.XTREAM_BOTH_FORMATS = false;
    const off: any[] = await addonWith('http://panel.tv/live/u/p/42.ts').getStreams('xc_1');
    expect(off.map((s) => [s.url, s.description])).toEqual([['http://panel.tv/live/u/p/42.ts', 'Live']]);
  });
});
