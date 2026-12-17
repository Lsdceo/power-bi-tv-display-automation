export interface UrlAnalysis {
  type: 'embed_public' | 'embed_org' | 'report_url' | 'unknown';
  isEmbeddable: boolean;
  suggestion: string;
  fixedUrl: string | null;
}

interface NormalizePowerBiUrlOptions {
  hideChrome?: boolean;
  tenantId?: string;
}

export function analyzeUrl(url: string): UrlAnalysis {
  const trimmed = extractUrlFromEmbed(url.trim());

  if (
    trimmed.includes('app.powerbi.com/view?r=') ||
    trimmed.includes('app.powerbigov.us/view?r=')
  ) {
    return {
      type: 'embed_public',
      isEmbeddable: true,
      suggestion: '✅ URL pública — funciona perfeitamente!',
      fixedUrl: normalizePowerBiUrl(trimmed, { hideChrome: true }),
    };
  }

  if (
    trimmed.includes('app.powerbi.com/reportEmbed') ||
    trimmed.includes('embedded/') ||
    trimmed.includes('/rdlEmbed?')
  ) {
    return {
      type: 'embed_org',
      isEmbeddable: true,
      suggestion: '✅ URL de embed — funciona se o navegador estiver autenticado.',
      fixedUrl: normalizePowerBiUrl(trimmed, { hideChrome: true }),
    };
  }

  const reportMatch = trimmed.match(/app\.powerbi\.com\/groups\/([a-f0-9-]+)\/reports\/([a-f0-9-]+)(?:\/([a-f0-9-]+))?/i);
  if (reportMatch) {
    return {
      type: 'report_url',
      isEmbeddable: false,
      suggestion: '⚠️ URL de relatório normal — pode falhar em iframe. Use a URL convertida para embed.',
      fixedUrl: normalizePowerBiUrl(trimmed, { hideChrome: true }),
    };
  }

  if (trimmed.includes('powerbi.com') || trimmed.includes('powerbigov.us')) {
    return {
      type: 'report_url',
      isEmbeddable: false,
      suggestion: '⚠️ URL do Power BI não compatível com iframe. Tente usar uma URL de embed/publicação.',
      fixedUrl: normalizePowerBiUrl(trimmed, { hideChrome: true }),
    };
  }

  return { type: 'unknown', isEmbeddable: true, suggestion: 'URL externa — compatibilidade depende do site.', fixedUrl: null };
}

export function extractUrlFromEmbed(input: string): string {
  const srcMatch = input.match(/src=["']([^"']+)["']/i);
  if (srcMatch) return srcMatch[1].replace(/&amp;/g, '&');
  return input.trim();
}

const SAFE_PROTOCOLS = ['https:', 'http:'];

export function isSafeUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return SAFE_PROTOCOLS.includes(parsed.protocol);
  } catch {
    return false;
  }
}

export function normalizePowerBiUrl(url: string, options: NormalizePowerBiUrlOptions = {}): string {
  const extracted = extractUrlFromEmbed(url);

  if (!extracted.includes('powerbi.com') && !extracted.includes('powerbigov.us')) {
    return extracted;
  }

  const urlObj = safeParseUrl(extracted);
  if (!urlObj) return extracted;

  const params = urlObj.searchParams;
  const ctid = params.get('ctid') || options.tenantId || getStoredTenantId();
  const bookmarkGuid = params.get('bookmarkGuid');
  const pageName = params.get('pageName');
  const filter = params.get('filter');

  const groupsMatch = extracted.match(/app\.powerbi\.com\/groups\/([a-f0-9-]+)\/reports\/([a-f0-9-]+)/i);
  if (groupsMatch) {
    const [, groupId, reportId] = groupsMatch;
    const embedUrl = new URL('https://app.powerbi.com/reportEmbed');
    embedUrl.searchParams.set('reportId', reportId);
    embedUrl.searchParams.set('groupId', groupId);
    embedUrl.searchParams.set('autoAuth', 'true');
    if (ctid) embedUrl.searchParams.set('ctid', ctid);
    if (bookmarkGuid) embedUrl.searchParams.set('bookmarkGuid', bookmarkGuid);
    if (pageName) embedUrl.searchParams.set('pageName', pageName);
    if (filter) embedUrl.searchParams.set('filter', filter);
    if (options.hideChrome) applyChromeParams(embedUrl);
    return embedUrl.toString();
  }

  if (extracted.includes('reportEmbed')) {
    const result = new URL(extracted);
    if (!result.searchParams.has('autoAuth')) result.searchParams.set('autoAuth', 'true');
    if (!result.searchParams.has('ctid') && ctid) result.searchParams.set('ctid', ctid);
    if (options.hideChrome) applyChromeParams(result);
    return result.toString();
  }

  if (extracted.includes('/view?r=')) {
    const result = new URL(extracted);
    if (options.hideChrome) {
      result.searchParams.set('navContentPaneEnabled', 'false');
      result.searchParams.set('filterPaneEnabled', 'false');
    }
    return result.toString();
  }

  return extracted;
}

export function storeTenantId(ctid: string) {
  if (typeof window === 'undefined') return;
  if (ctid) localStorage.setItem('pbi-tenant-id', ctid);
}

export function getStoredTenantId(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('pbi-tenant-id');
}

export function extractTenantId(url: string): string | null {
  const match = url.match(/ctid=([a-f0-9-]+)/i);
  return match ? match[1] : null;
}

function applyChromeParams(url: URL) {
  url.searchParams.set('navContentPaneEnabled', 'false');
  url.searchParams.set('filterPaneEnabled', 'false');
  url.searchParams.set('actionBarEnabled', 'false');
}

function safeParseUrl(url: string): URL | null {
  try {
    return new URL(url);
  } catch {
    return null;
  }
}
