/**
 * 演示模式使用的模拟数据生成器。未连接服务器时，可开启“演示模式”预览界面。
 */
import type {
  ConnectionItem,
  ConnectionsSnapshot,
  LogEntry,
  ProxiesResponse,
  ProxyProvidersResponse,
  RuleProvidersResponse,
  RulesResponse,
  VersionInfo,
} from '@/types/mihomo'
import { uid } from './format'

export const demoVersion: VersionInfo = {
  version: 'v1.19.0 (demo)',
  meta: true,
  premium: false,
}

const demoNodeNames = [
  '🇭🇰 香港 01',
  '🇭🇰 香港 02',
  '🇯🇵 东京 01',
  '🇸🇬 新加坡 01',
  '🇺🇸 洛杉矶 01',
  '🇺🇸 纽约 01',
  '🇹🇼 台北 01',
  '🇰🇷 首尔 01',
]

/** 演示模式下用户切换过的节点（模块内记忆，让演示数据也能“记住”选择） */
const demoSelections: Record<string, string> = {}
export const demoConfig: { mode: string } = { mode: 'rule' }

export function setDemoSelection(group: string, name: string) {
  demoSelections[group] = name
}

export function buildDemoProxies(): ProxiesResponse {
  const proxies: ProxiesResponse['proxies'] = {}
  const allNames = demoNodeNames.concat(['DIRECT', 'REJECT'])

  proxies['GLOBAL'] = {
    name: 'GLOBAL',
    type: 'Selector',
    now: demoNodeNames[0],
    all: allNames,
    udp: true,
  }
  proxies['🚀 节点选择'] = {
    name: '🚀 节点选择',
    type: 'Selector',
    now: demoNodeNames[0],
    all: demoNodeNames,
    udp: true,
  }
  proxies['♻️ 自动选择'] = {
    name: '♻️ 自动选择',
    type: 'URLTest',
    now: demoNodeNames[2],
    all: demoNodeNames,
    udp: true,
  }
  proxies['🎯 全球直连'] = { name: '🎯 全球直连', type: 'Selector', now: 'DIRECT', all: ['DIRECT'] }
  proxies['DIRECT'] = { name: 'DIRECT', type: 'Direct', udp: true, alive: true }
  proxies['REJECT'] = { name: 'REJECT', type: 'Reject', alive: true }

  demoNodeNames.forEach((n, i) => {
    proxies[n] = {
      name: n,
      type: i % 3 === 0 ? 'Trojan' : i % 3 === 1 ? 'Vmess' : 'Shadowsocks',
      udp: true,
      alive: true,
      history: [{ time: new Date().toISOString(), delay: 60 + ((i * 53) % 420) }],
    }
  })

  for (const [group, name] of Object.entries(demoSelections)) {
    if (proxies[group]) proxies[group] = { ...proxies[group], now: name }
  }
  return { proxies }
}

export function buildDemoRules(): RulesResponse {
  const samples: { type: string; payload: string; proxy: string }[] = [
    { type: 'DOMAIN-SUFFIX', payload: 'google.com', proxy: '🚀 节点选择' },
    { type: 'DOMAIN-SUFFIX', payload: 'github.com', proxy: '🚀 节点选择' },
    { type: 'DOMAIN-KEYWORD', payload: 'openai', proxy: '🚀 节点选择' },
    { type: 'DOMAIN-SUFFIX', payload: 'cn', proxy: '🎯 全球直连' },
    { type: 'GEOIP', payload: 'CN', proxy: '🎯 全球直连' },
    { type: 'DOMAIN-SUFFIX', payload: 'apple.com', proxy: '♻️ 自动选择' },
    { type: 'IP-CIDR', payload: '192.168.0.0/16', proxy: 'DIRECT' },
    { type: 'DOMAIN-SUFFIX', payload: 'doubleclick.net', proxy: 'REJECT' },
    { type: 'MATCH', payload: '', proxy: '🚀 节点选择' },
  ]
  return { rules: samples.map((s) => ({ ...s, size: 1 })) }
}

export function buildDemoProviders(): { rule: RuleProvidersResponse; proxy: ProxyProvidersResponse } {
  return {
    rule: {
      providers: {
        reject: {
          name: 'reject',
          type: 'Rule',
          vehicleType: 'HTTP',
          behavior: 'domain',
          ruleCount: 1280,
          updatedAt: new Date(Date.now() - 3600_000).toISOString(),
        },
        direct: {
          name: 'direct',
          type: 'Rule',
          vehicleType: 'HTTP',
          behavior: 'classical',
          ruleCount: 320,
          updatedAt: new Date(Date.now() - 7200_000).toISOString(),
        },
      },
    },
    proxy: {
      providers: {
        provider01: {
          name: 'provider01',
          type: 'Proxy',
          vehicleType: 'HTTP',
          updatedAt: new Date(Date.now() - 1800_000).toISOString(),
          proxies: demoNodeNames.slice(0, 4).map((n) => ({ name: n, type: 'Shadowsocks', alive: true })),
        },
      },
    },
  }
}

let demoConnCounter = 0
function randomConn(): ConnectionItem {
  demoConnCounter += 1
  const hosts = ['api.openai.com', 'github.com', 'www.google.com', 'cdn.jsdelivr.net', 'discord.com', 'x.com']
  const host = hosts[demoConnCounter % hosts.length]
  return {
    id: uid(),
    metadata: {
      network: Math.random() > 0.2 ? 'tcp' : 'udp',
      type: 'HTTPS',
      sourceIP: '192.168.1.' + (2 + (demoConnCounter % 20)),
      destinationIP: '142.250.' + (demoConnCounter % 255) + '.' + (demoConnCounter % 200),
      sourcePort: String(30000 + demoConnCounter),
      destinationPort: '443',
      host,
      process: 'demo-process',
    },
    upload: Math.floor(Math.random() * 500000),
    download: Math.floor(Math.random() * 5000000),
    start: new Date(Date.now() - Math.floor(Math.random() * 600_000)).toISOString(),
    chains: [demoNodeNames[demoConnCounter % demoNodeNames.length], '🚀 节点选择'],
    rule: 'DOMAIN-SUFFIX',
    rulePayload: host,
  }
}

/**
 * 演示连接池：保持同一批连接（id 不变）并让流量逐帧递增，
 * 这样按连接差分估算的速率才有意义；偶尔关闭/新建少量连接模拟真实变化。
 */
let demoPool: ConnectionItem[] = []
let demoDownTotal = 55_834_291_293
let demoUpTotal = 3_221_932_112

export function buildDemoConnections(count = 18): ConnectionsSnapshot {
  if (demoPool.length === 0) {
    demoPool = Array.from({ length: count }, () => randomConn())
  } else {
    // 约 10% 的连接结束，再补充新连接，数量向 count 靠拢
    demoPool = demoPool.filter(() => Math.random() > 0.1)
    while (demoPool.length < count) demoPool.push(randomConn())
    if (demoPool.length > count) demoPool = demoPool.slice(0, count)
  }
  demoPool = demoPool.map((c) => {
    const dDown = Math.random() < 0.6 ? Math.floor(Math.random() * 400_000) : 0
    const dUp = Math.random() < 0.6 ? Math.floor(Math.random() * 40_000) : 0
    demoDownTotal += dDown
    demoUpTotal += dUp
    return { ...c, download: (Number(c.download) || 0) + dDown, upload: (Number(c.upload) || 0) + dUp }
  })
  return {
    downloadTotal: demoDownTotal,
    uploadTotal: demoUpTotal,
    connections: demoPool,
    memory: 92 * 1024 * 1024,
  }
}

const demoLogLevels = ['info', 'warning', 'error', 'debug']
const demoLogSamples = [
  '[TCP] 192.168.1.12:51233 --> api.openai.com:443 match DOMAIN-SUFFIX using 🚀 节点选择',
  '[UDP] 192.168.1.14:50211 --> 8.8.8.8:53 match GEOIP using 🎯 全球直连',
  'start initial compatible provider default, path: ./proxies.yaml',
  'Common Rule set positive-domain.mrs updated',
  '连接测试超时: 🇺🇸 洛杉矶 01',
  'HTTP(S) proxy listening at: *:7890',
]

export function randomDemoLog(): LogEntry {
  return {
    id: uid(),
    time: Date.now(),
    type: demoLogLevels[Math.floor(Math.random() * demoLogLevels.length)],
    payload: demoLogSamples[Math.floor(Math.random() * demoLogSamples.length)],
  }
}

/** 生成一段模拟的下载/上传速率曲线数据 */
export function randomTraffic(prevDown: number, prevUp: number): { up: number; down: number } {
  const down = Math.max(200_000, prevDown + (Math.random() - 0.45) * 800_000)
  const up = Math.max(8_000, prevUp + (Math.random() - 0.45) * 120_000)
  return { up, down }
}
