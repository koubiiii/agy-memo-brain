// Generic, Privacy-Clean External Memory Bridge (`~/.mnemon` Importer & Starter Palace Seeder)
// 1. Non-destructively imports `~/.mnemon` (`runtime/memories.json` + `documents/index.json` + `documents/active/*.md`) if present.
// 2. Supports optional user-private curation overrides at `~/.gemini/config/agy-palace-data/local-curated.json` (never committed to Git).
// 3. On a fresh Windows installation with an empty DB and no `~/.mnemon`, seeds 3 clean Windows + Antigravity starter Loci
//    so the Memory Palace Atlas, Side-Pane Visualizer, and Recall Profiler work immediately out of the box.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { sha256, slugify } from './compiler.mjs';

export function getHomeDir(env = process.env) {
  if (process.platform === 'win32') {
    const driveHome = env.HOMEDRIVE && env.HOMEPATH ? `${env.HOMEDRIVE}${env.HOMEPATH}` : '';
    return env.USERPROFILE || driveHome || env.HOME || os.homedir();
  }
  return env.HOME || env.USERPROFILE || os.homedir();
}

export function resolveMnemonDir(env = process.env) {
  if (env.MNEMON_DIR) return path.resolve(env.MNEMON_DIR);
  return path.join(getHomeDir(env), '.mnemon');
}

function loadOptionalLocalCuration(env = process.env) {
  const p = path.join(getHomeDir(env), '.gemini', 'config', 'agy-palace-data', 'local-curated.json');
  if (!fs.existsSync(p)) return { memoryRules: [], docMap: {}, extraSeeds: [], extraSynapses: [] };
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return { memoryRules: [], docMap: {}, extraSeeds: [], extraSynapses: [] };
  }
}

export const DEFAULT_STARTER_SEED = [
  {
    wing: 'system-ops',
    wingLabel: '系统与磁盘殿',
    room: 'windows-storage',
    roomLabel: 'Windows 磁盘与目录室',
    slug: 'windows-junction-migration-protocol',
    title: 'Windows 应用数据无损跨盘迁移（robocopy + mklink /J）标准流程',
    importance: 'critical',
    cues: ['c盘清理', 'mklink', 'robocopy', '软链接', '目录联接', 'junction', '跨盘迁移'],
    essence: '迁移 C 盘大型应用/游戏目录标准四步：①先确认目标应用后台进程已完全退出；②用 `robocopy "<源>" "<目标>" /E /COPYALL /XJ` 镜像复制；③将原目录重命名为 `.bak` 备份后执行 `cmd /c mklink /J "<原路径>" "<新路径>"` 建立目录联接；④验证读写正常后再删除 `.bak`。❌ 切勿在进程占用时直接剪切覆盖。',
    chronicle: `# Windows 目录联接（Junction）安全迁移规程

## 适用场景
当 \`C:\\Users\\<User>\\AppData\\Local\` 或 \`C:\\ProgramData\` 下应用数据体积过大时，通过 NTFS Junction 可在不破坏原路径兼容性的前提下将数据迁至大容量数据盘。

## 标准步骤
1. 检查进程：\`Get-Process\` 确认相关进程已退出。
2. 完整镜像：\`robocopy "<Source>" "<Dest>" /E /COPYALL /XJ /R:2 /W:2\`（退出码 \`< 8\` 均代表复制成功）。
3. 原子切换：重命名原目录为 \`<Source>.bak\`，再执行 \`cmd /c mklink /J "<Source>" "<Dest>"\`。
4. 回滚/清理：启动软件验证无误后执行 \`Remove-Item -Recurse -Force "<Source>.bak"\`。`
  },
  {
    wing: 'system-ops',
    wingLabel: '系统与磁盘殿',
    room: 'powershell-sandbox',
    roomLabel: 'PowerShell 与沙箱排障室',
    slug: 'windows-powershell51-utf8-bom-and-driveinfo',
    title: 'Windows PowerShell 5.1 中文脚本 UTF-8 BOM 规范与无提权查盘技巧',
    importance: 'normal',
    cues: ['powershell 5.1', 'utf-8 bom', '乱码', '语法错误', 'DriveInfo', 'Win32_LogicalDisk'],
    essence: '①Windows PowerShell 5.1（`powershell.exe`）读取无 BOM 的含中文 `.ps1` 脚本会按系统 ANSI 代码页解析，导致中文引号/标点触发假语法错误；✅ 含中文 `.ps1` 必须保存为 **UTF-8 with BOM (`EF BB BF`)**。②受限沙箱禁调 WMI `Get-CimInstance Win32_LogicalDisk`；✅ 改用 `.NET` `[System.IO.DriveInfo]::GetDrives()` 零提权瞬时查询各盘剩余空间。',
    chronicle: `# Windows PowerShell 5.1 实战避坑记录

## 1. UTF-8 with BOM 编码要求
Windows 自带的 \`powershell.exe\` 5.1 默认将无 BOM 文件视作本地代码页（如 GBK），当 UTF-8 中文字符尾字节与引号字节碰撞时会报出难以定位的语法解析错误。编写含中文的 \`.ps1\` 脚本务必写入 \`EF BB BF\` 文件头。

## 2. 沙箱环境查询磁盘空间
\`[System.IO.DriveInfo]::GetDrives() | Where-Object { $_.IsReady } | Select-Object Name, VolumeLabel, TotalFreeSpace, TotalSize\` 可绕开 WMI/CIM 服务权限限制。`
  },
  {
    wing: 'agy-engineering',
    wingLabel: 'Antigravity工程殿',
    room: 'palace-guide',
    roomLabel: '记忆宫殿运行机制室',
    slug: 'agy-palace-architecture-axiom',
    title: '记忆宫殿 v2.0（海马体—新皮层）四级分辨率与检索约定',
    importance: 'pinned',
    axiom: '宫殿默认按提问自动闪回树突棘微切片(L1-Facet)+必带❌红线;需完整步骤/回滚时按#slug调palace_recall读L2(#agy-palace-architecture-axiom)',
    cues: ['记忆宫殿', 'agy-palace', 'palace_recall', 'palace_store', '树突棘', '闪回'],
    essence: '`agy-palace` v2.0 采用四级渐进印迹：`L0` 空间路标（~15t）→ `L0.5` 基石公理（~25t）→ `L1-Facet` 树突棘聚焦微切片（~60-115t，由 `PreInvocation` 钩子 `<10ms` 零轮次自动闪回并按会话去重）→ `L2` 完整 Markdown 原卷（支持 `section` 单章切片读取）。新排障经验调 `palace_store` 归入对应 `wing/room`。',
    chronicle: `# 记忆宫殿 v2.0 运行指南

- 右侧边栏点击 \`+\` 选择 **🏛️ 记忆宫殿** 可打开可视化空间漫游、2 跳因果突触星图、拼写容错闪回实验室与海马体提炼箱。
- 命令行维护：\`node "%USERPROFILE%\\.gemini\\config\\plugins\\agy-palace\\src\\palace-cli.mjs" doctor\`。`
  }
];

function inferFallbackWingRoom(title, content) {
  const s = `${title}\n${content}`.toLowerCase();
  if (/(cdp|automation|script|dns|proxy|cron|schtasks|定时|自动化|浏览器)/.test(s)) {
    return { wing: 'automation-ops', room: 'automation-scripts', roomLabel: '脚本与自动化室' };
  }
  if (/(prompt|style|persona|preference|workflow|安全边界|偏好|工作流|提示词)/.test(s)) {
    return { wing: 'domain-prefs', room: 'workflow-rules', roomLabel: '工作流与偏好室' };
  }
  if (/(pnpm|npm|node_modules|git|build|compile|typescript|python|依赖|架构)/.test(s)) {
    return { wing: 'code-architecture', room: 'toolchain-deps', roomLabel: '工具链与依赖室' };
  }
  if (/(antigravity|mcp|hook|plugin|compact|palace)/.test(s)) {
    return { wing: 'agy-engineering', room: 'runtime-ux', roomLabel: '宿主机制与交互室' };
  }
  return { wing: 'system-ops', room: 'windows-storage', roomLabel: 'Windows 磁盘与目录室' };
}

/**
 * Synchronizes `~/.mnemon` (if present) or seeds starter welcome Loci on an empty database.
 * 100% non-destructive to existing Palace Loci and read-only on `~/.mnemon`.
 */
export function syncMnemonToPalace(
  palaceDb,
  { mnemonDir = resolveMnemonDir(), seedStarterIfEmpty = true, force = false } = {}
) {
  const localCurated = loadOptionalLocalCuration();
  const memoryRules = Array.isArray(localCurated.memoryRules) ? localCurated.memoryRules : [];
  const docMap = localCurated.docMap || {};

  // Map existing source_ref -> locus id so previously curated Loci are never duplicated by generic slugs!
  const existingBySourceRef = new Map(
    palaceDb.db
      .prepare(`SELECT source_ref, id FROM loci WHERE source_ref != '' AND status = 'active'`)
      .all()
      .map((r) => [r.source_ref, r.id])
  );

  const batch = [];
  const docUuidToLocusId = new Map();
  const rawDocReferences = [];

  // 1. Optional ~/.mnemon/runtime/memories.json import
  const memJsonPath = path.join(mnemonDir, 'runtime', 'memories.json');
  let mnemonMemoriesCount = 0;
  if (fs.existsSync(memJsonPath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(memJsonPath, 'utf8'));
      const entries = Array.isArray(raw.entries) ? raw.entries : [];
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const content = String(entry.content || '').trim();
        if (!content) continue;
        mnemonMemoriesCount++;

        const curated = memoryRules.find((c) => c.match && content.includes(c.match));
        const fallback = inferFallbackWingRoom('', content);
        const sourceHash = sha256(content).slice(0, 12);

        const sourceRef = `mnemon-mem-${sourceHash}`;
        if (!curated && existingBySourceRef.has(sourceRef)) {
          continue;
        }
        if (curated) {
          batch.push({
            wing: curated.wing,
            room: curated.room,
            roomLabel: curated.roomLabel,
            slug: curated.slug,
            title: curated.title,
            axiom: curated.axiom,
            cues: curated.cues,
            essence: curated.essence,
            chronicle: content,
            importance: curated.importance || (entry.importance === 'critical' ? 'critical' : 'normal'),
            source: 'mnemon:memory',
            sourceRef: `mnemon-mem-${sourceHash}`,
            createdAt: entry.created_at,
            updatedAt: entry.updated_at
          });
        } else {
          const firstClause = content.split(/[：:。\n]/)[0].replace(/[#*`]/g, '').trim().slice(0, 36);
          batch.push({
            wing: fallback.wing,
            room: fallback.room,
            roomLabel: fallback.roomLabel,
            slug: `mnemon-${slugify(firstClause, 'mem').slice(0, 28)}-${sourceHash.slice(0, 6)}`,
            title: firstClause || `导入记忆 #${i + 1}`,
            chronicle: content,
            importance: entry.importance === 'critical' ? 'critical' : 'normal',
            source: 'mnemon:memory',
            sourceRef: `mnemon-mem-${sourceHash}`,
            createdAt: entry.created_at,
            updatedAt: entry.updated_at
          });
        }
      }
    } catch {}
  }

  // 2. Optional ~/.mnemon/documents/index.json + active/*.md import
  const docIndexPath = path.join(mnemonDir, 'documents', 'index.json');
  let mnemonDocsCount = 0;
  if (fs.existsSync(docIndexPath)) {
    try {
      const idxData = JSON.parse(fs.readFileSync(docIndexPath, 'utf8'));
      const docs = Array.isArray(idxData.documents) ? idxData.documents : [];
      for (const doc of docs) {
        if (doc.status && doc.status !== 'active') continue;
        const mdPath = path.join(mnemonDir, doc.relativePath || path.join('documents', 'active', doc.filename));
        const mdContent = fs.existsSync(mdPath)
          ? fs.readFileSync(mdPath, 'utf8')
          : `# ${doc.title}\n\n${doc.description || ''}`;
        mnemonDocsCount++;

        const curatedDoc = docMap[doc.id];
        const fallback = inferFallbackWingRoom(doc.title, mdContent);
        if (!curatedDoc && existingBySourceRef.has(doc.id)) {
          docUuidToLocusId.set(doc.id, existingBySourceRef.get(doc.id));
          continue;
        }
        const wing = curatedDoc?.wing || fallback.wing;
        const room = curatedDoc?.room || fallback.room;
        const slug = curatedDoc?.slug || slugify(doc.filename?.replace(/\.md$/i, '') || doc.title, 'doc');
        const locusId = `${wing}/${room}/${slug}`;
        docUuidToLocusId.set(doc.id, locusId);

        const uuidRe = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;
        let um;
        while ((um = uuidRe.exec(mdContent)) !== null) {
          const refUuid = um[0].toLowerCase();
          if (refUuid !== String(doc.id).toLowerCase()) {
            rawDocReferences.push({ fromLocusId: locusId, targetDocUuid: refUuid });
          }
        }

        batch.push({
          id: locusId,
          wing,
          room,
          roomLabel: curatedDoc?.roomLabel || fallback.roomLabel,
          slug,
          title: curatedDoc?.title || doc.title,
          cues: curatedDoc?.cues || [...(doc.sourcePaths || [])],
          essence: curatedDoc?.essence || undefined,
          chronicle: mdContent,
          importance: curatedDoc?.importance || 'normal',
          source: 'mnemon:document',
          sourceRef: doc.id,
          createdAt: doc.createdAt,
          updatedAt: doc.updatedAt
        });
      }
    } catch {}
  }

  if (Array.isArray(localCurated.extraSeeds)) {
    for (const item of localCurated.extraSeeds) {
      batch.push({ ...item, source: 'palace:local-seed', sourceRef: `seed-${item.slug}` });
    }
  }

  // 3. If user has an existing populated Palace DB and no new .mnemon items changed, do NOT overwrite!
  const currentStats = palaceDb.getStats();
  if (batch.length === 0) {
    if (currentStats.activeLoci === 0 && seedStarterIfEmpty) {
      const stored = palaceDb.storeBatch(
        DEFAULT_STARTER_SEED.map((s) => ({ ...s, source: 'palace:starter', sourceRef: `starter-${s.slug}` }))
      );
      try {
        palaceDb.linkLoci(
          'windows-junction-migration-protocol',
          'windows-powershell51-utf8-bom-and-driveinfo',
          'shares_env',
          0.84,
          'Windows PowerShell 磁盘扫描与软链接迁移协同规程'
        );
      } catch {}
      palaceDb.getAutomaton();
      return {
        skippedUnchanged: false,
        seededStarter: true,
        mnemonMemoriesCount: 0,
        mnemonDocsCount: 0,
        totalStored: stored.length,
        synapsesWired: 1,
        stats: palaceDb.getStats()
      };
    }
    return {
      skippedUnchanged: true,
      mnemonMemoriesCount: 0,
      mnemonDocsCount: 0,
      stats: currentStats
    };
  }

  const syncSignature = sha256(batch.map((b) => `${b.id || b.slug}:${b.chronicle?.length}`).join('|'));
  if (!force && palaceDb.getMeta('mnemon_sync_hash') === syncSignature && currentStats.activeLoci >= batch.length) {
    return {
      skippedUnchanged: true,
      mnemonMemoriesCount,
      mnemonDocsCount,
      stats: currentStats
    };
  }

  const stored = palaceDb.storeBatch(batch);

  const synapsesToWire = [
    ...rawDocReferences
      .map((r) => ({
        src: r.fromLocusId,
        dst: docUuidToLocusId.get(r.targetDocUuid),
        rel: 'shares_env',
        weight: 0.85,
        note: '原卷文档显式交叉引用'
      }))
      .filter((x) => x.src && x.dst),
    ...(Array.isArray(localCurated.extraSynapses) ? localCurated.extraSynapses : [])
  ];

  let wiredCount = 0;
  for (const s of synapsesToWire) {
    try {
      palaceDb.linkLoci(s.src, s.dst, s.rel || 'related_to', s.weight || 0.8, s.note || '');
      wiredCount++;
    } catch {}
  }

  palaceDb.setMeta('mnemon_sync_hash', syncSignature);
  palaceDb.getAutomaton();

  return {
    skippedUnchanged: false,
    mnemonMemoriesCount,
    mnemonDocsCount,
    totalStored: stored.length,
    synapsesWired: wiredCount,
    stats: palaceDb.getStats()
  };
}
